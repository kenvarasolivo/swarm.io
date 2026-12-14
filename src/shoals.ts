import * as T from 'three'
import { seeded } from './school'
import type { Predator } from './ocean'

// Distant shoals live below the play plane. Each drifts independently, scattering
// along the predator's path and fading before it reaches the edge of its route.
export class Shoals {
  private mesh: T.InstancedMesh
  private samples: number[] = []
  private obj = new T.Object3D()
  constructor(scene: T.Scene, clock: { value: number }) {
    const material = new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
        uniform float clock;
        void main(){
          p=uv*2.-1.;
          p.y+=sin(clock*5.+instanceMatrix[3].x*.19+p.x*4.)*.2*max(0.,-p.x);
          gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec2 p;
        void main(){
          float body=length((p-vec2(.16,0.))*vec2(1.34,2.1));
          float fluke=max(p.x+.42,abs(p.y)-(-p.x-.42)*1.25);
          float a=min(body-1.,fluke);
          gl_FragColor=vec4(.001,.036,.069,.48*(1.-smoothstep(-.03,.22,a)));
        }`,
    })
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, 180)
    this.mesh.renderOrder = 4
    this.mesh.frustumCulled = false
    scene.add(this.mesh)
    const r = seeded(88)
    for (let i = 0; i < 180 * 3; i++) this.samples.push(r())
  }
  hide() {
    this.mesh.count = 0
  }
  draw(t: number, x: number, y: number, w: number, h: number, p?: Predator) {
    const m = this.mesh,
      obj = this.obj,
      arr = this.samples
    m.count = 0
    const menu = !p
    for (let group = 0; group < (menu ? 2 : 6); group++) {
      const direction = group % 2 === 0 ? 1 : -1
      const u = (((t * 0.023 + group * 0.39 + 0.86) % 1) - 0.5) * 1.6
      const drift = (t * 65 + group * 1140) * direction - x
      const cx = menu ? x + w * u * direction : x + drift - Math.round(drift / 2950) * 2950
      const cy = menu ? y + h * (0.31 - group * 0.49) : ((group * 347 - y + 6000) % 2000) + y - 1000
      for (let j = 0; j < 24; j++) {
        const i = (group * 24 + j) * 3
        let a = cx + (arr[i] - 0.5) * 201,
          b = cy + (arr[i + 1] - 0.5) * 92 + 23 * Math.sin(t * 0.72 + j * 0.087)
        if (Math.abs(a - x) > 0.7 * w + 30 || Math.abs(b - y) > 0.7 * h + 30) continue
        let angle = 0.22 * Math.cos(t * 0.72 + j * 0.087)
        if (p?.active) {
          const dx = a - p.x,
            dy = b - p.y
          const scatter = Math.max(0, 1 - Math.hypot(dx, dy) / 380)
          a += dx * scatter * 1.65
          b += dy * scatter * 1.65
          angle += scatter * 3 * Math.sin(j)
        }
        const size = (10 + arr[i + 2] * 19) * (menu ? 1 : Math.min(1, 1350 / w))
        obj.position.set(a, b, -0.19 * h)
        obj.rotation.z = angle + (direction < 0 ? Math.PI : 0)
        obj.scale.set(size, size * 0.55, 1)
        obj.updateMatrix()
        m.setMatrixAt(m.count++, obj.matrix)
      }
    }
    m.instanceMatrix.needsUpdate = true
  }
}
