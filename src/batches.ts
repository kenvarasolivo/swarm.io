import * as T from 'three'
import fragment from './fish.glsl?raw'
import { clamp } from './school'

const fishVertex = `
attribute vec4 pose, action, traits;
attribute vec3 hue;
varying vec2 coord;
varying vec3 tint;
varying vec4 swim,gene;
void main(){
  coord=vec2(uv.x*5.45-4.,(uv.y-.5)*3.);
  vec2 p=coord*pose.w;
  p.x*=1.+action.z*.18+traits.x*.34;
  float c=cos(pose.z),s=sin(pose.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(pose.xy+mat2(c,s,-s,c)*p,0.,1.);
  tint=hue;swim=action;gene=traits;
}`
const moteVertex = `attribute vec4 pose,action;
attribute vec3 hue;
varying vec2 v;
varying vec4 info;
varying vec3 tint;
void main(){
  v=uv*2.-1.;info=action;tint=hue;
  gl_Position=projectionMatrix*viewMatrix*vec4(pose.xy+v*pose.w,pose.z,1.);
}`
const moteFragment = `varying vec2 v;
varying vec4 info;
varying vec3 tint;
void main(){
  float d=length(v);
  float l=0.;
  float f=info.x;
  if(f<.5)l=exp(-d*d*5.)*(1.-d);
  else if(f<1.5){
    l=.51*exp(-d*4.8)+1.-smoothstep(.049,.176,d);
    l+=exp(-abs(d-.238)*46.)*.22;
    l+=exp(-length(v-vec2(.21,.21))*22.)*.73+exp(-length(v+vec2(.29,.06))*27.)*.82;
    l+=.35*exp(-abs(v.x*v.y)*152.)*(1.-smoothstep(0.,.66,d));
  }else if(f<2.5){
    l=exp(-abs(d-.84)*info.z)*.74;
  }else{
    l=.37*exp(-abs(d-.73)*17.)+.9*exp(-length(v-vec2(-.39,.51))*8.);
  }
  gl_FragColor=vec4(tint*max(0.,l)*info.y,1.);
}`
export class Batch {
  geometry = new T.InstancedBufferGeometry()
  private attrs: T.InstancedBufferAttribute[] = []
  private count = 0
  private pose
  private hue
  private action
  private traits
  constructor(
    scene: T.Scene,
    private cap: number,
    fish: boolean,
  ) {
    const g = this.geometry
    const base = new T.PlaneGeometry(1, 1)
    g.setIndex(base.index)
    g.setAttribute('position', base.attributes.position)
    g.setAttribute('uv', base.attributes.uv)
    const attr = (name: string, width: number) => {
      const data = new Float32Array(cap * width)
      const buf = new T.InstancedBufferAttribute(data, width).setUsage(T.DynamicDrawUsage)
      g.setAttribute(name, buf)
      this.attrs.push(buf)
      return data
    }
    this.pose = attr('pose', 4)
    this.hue = attr('hue', 3)
    this.action = attr('action', 4)
    this.traits = fish ? attr('traits', 4) : new Float32Array(0)
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader: fish ? fishVertex : moteVertex,
        fragmentShader: fish ? fragment : moteFragment,
        depthWrite: false,
        depthTest: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = fish ? 9 : 7
    scene.add(mesh)
  }
  push(
    x: number,
    y: number,
    z: number,
    size: number,
    color: number[],
    a: number,
    b: number,
    c = 0,
    d = 0,
    genes?: number[],
  ) {
    if (this.count >= this.cap) return
    const i = this.count++ * 4
    this.pose[i] = x
    this.pose[i + 1] = y
    this.pose[i + 2] = z
    this.pose[i + 3] = size
    this.hue.set(color, i * 0.75)
    this.action[i] = a
    this.action[i + 1] = b
    this.action[i + 2] = c
    this.action[i + 3] = d
    if (genes) this.traits.set(genes, i)
  }
  flush() {
    this.geometry.instanceCount = this.count
    for (const a of this.attrs) {
      a.clearUpdateRanges()
      if (this.count) {
        a.addUpdateRange(0, this.count * a.itemSize)
        a.needsUpdate = true
      }
    }
    this.count = 0
  }
}
export class Lines {
  private geom = new T.BufferGeometry()
  private xy = new Float32Array(180000)
  private rgb = new Float32Array(180000)
  private count = 0
  constructor(scene: T.Scene) {
    this.geom.setAttribute('position', new T.BufferAttribute(this.xy, 3).setUsage(T.DynamicDrawUsage))
    this.geom.setAttribute('color', new T.BufferAttribute(this.rgb, 3).setUsage(T.DynamicDrawUsage))
    const line = new T.LineSegments(
      this.geom,
      new T.LineBasicMaterial({
        transparent: true,
        vertexColors: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    line.frustumCulled = false
    line.renderOrder = 6
    scene.add(line)
  }
  point(x: number, y: number, intensity: number) {
    const a = clamp(intensity)
    this.xy[this.count] = x
    this.rgb[this.count++] = a * 0.28
    this.xy[this.count] = y
    this.rgb[this.count++] = a
    this.xy[this.count] = 0
    this.rgb[this.count++] = a * 0.96
  }
  flush() {
    this.geom.setDrawRange(0, this.count / 3)
    for (const attr of Object.values(this.geom.attributes)) {
      const a = attr as T.BufferAttribute
      a.clearUpdateRanges()
      if (this.count) {
        a.addUpdateRange(0, this.count)
        a.needsUpdate = true
      }
    }
    this.count = 0
  }
}
