import * as T from 'three'
import { seeded, tau } from './school'

type Ink = CanvasRenderingContext2D
// Branching fans, ribbon kelp and luminous polyp colonies, painted into local textures.
function garden(
  c: Ink,
  random: () => number,
  x: number,
  y: number,
  h: number,
  kind: number,
  ink: string,
  lit: boolean,
) {
  const r = random
  c.save()
  c.translate(x, y)
  c.scale(h, h)
  c.fillStyle = c.strokeStyle = ink
  c.lineCap = 'round'
  function branch(x: number, y: number, angle: number, l: number, depth: number) {
    const u = x + l * Math.sin(angle),
      v = y - l * Math.cos(angle)
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x, y - l * 0.4, u, v)
    c.lineWidth = 0.004 + depth * depth * 0.0016
    c.stroke()
    if (depth > 0) {
      branch(u, v, angle + r() * 0.64 - 0.15, l * (0.61 + r() * 0.39), depth - 1)
      branch(u, v, angle - r() * 0.64 + 0.15, l * (0.61 + r() * 0.39), depth - 1)
      if (r() < 0.24) branch(u, v, angle + r() - 0.5, l * 0.66, depth - 1)
    } else if (lit) {
      c.fillStyle = '#82fff2'
      c.beginPath()
      c.arc(u, v, 0.009, 0, tau)
      c.fill()
    }
  }
  if (kind === 0) {
    for (let i = 0; i < 5; i++) branch(0, 0, r() * 1.9 - 0.95, 0.12 + r() * 0.16, 5)
  } else if (kind === 1) {
    for (let i = 0; i < 12; i++) {
      const u = r() * 1.1 - 0.55,
        l = 0.23 + 0.87 * r(),
        d = r() * 0.4 - 0.2,
        b = r() * 0.05 + 0.014
      c.beginPath()
      c.moveTo(0, 0.1)
      c.bezierCurveTo(u - d, -l * 0.6, u + d, -l * 0.6, u, -l)
      c.bezierCurveTo(u + d + b, -l * 0.64, u - d + b * 2, -l * 0.58, 0, 0.1)
      c.fill()
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const u = r() * 1.55 - 0.775,
        v = -0.12 - r() * 0.87
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(u * 0.75, v * 0.35, u, v)
      c.lineWidth = 0.013
      c.stroke()
      c.fillStyle = ink
      c.beginPath()
      c.ellipse(u, v, 0.037, 0.113, u * 0.8, 0, tau)
      c.fill()
      if (lit) {
        const g = c.createRadialGradient(u, v, 0, u, v, 0.24)
        g.addColorStop(0, '#c7ffff')
        g.addColorStop(0.14, '#24ffdfcc')
        g.addColorStop(0.32, '#00ffda43')
        g.addColorStop(1, '#00aafa00')
        c.fillStyle = g
        c.fillRect(u - 0.25, v - 0.25, 0.5, 0.5)
      }
    }
  }
  c.restore()
}
function canvas(w: number, h: number) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  return a.getContext('2d')!
}
function texture(c: Ink) {
  const tex = new T.CanvasTexture(c.canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function coastline(layer: number) {
  const c = canvas(2048, 1152),
    r = seeded(9981 + layer)
  for (let side = 0; side < 2; side++) {
    c.save()
    if (side) {
      c.translate(2048, 0)
      c.scale(-1, 1)
    }
    const base = layer === 0 ? '#063446' : layer === 1 ? '#032032' : '#010e1b'
    const top = layer === 0 ? '#0c4e5d' : layer === 1 ? '#064055' : '#073043'
    const height = (x: number) =>
      1150 -
      (side ? 620 : 450) * Math.exp(-x / 310) +
      layer * 138 +
      Math.sin(x * 0.021) * 26 +
      Math.sin(x * 0.008) * 51
    for (let i = 0; i < 105; i++) {
      const x = r() * 1010
      garden(c, r, x, height(x) + 12, 25 + r() * 155, r() < 0.25 ? 0 : 1, base, false)
    }
    for (let i = 0; i < 270; i++) {
      const x = r() * 1100,
        y = height(x) + r() * 180,
        sz = 14 + r() * 118
      const g = c.createLinearGradient(x, y - sz * 0.63, x, y + sz * 0.19)
      g.addColorStop(0, top)
      g.addColorStop(0.35, base)
      g.addColorStop(1, base)
      c.fillStyle = g
      c.beginPath()
      for (let j = 0; j < 20; j++) {
        const a = (tau * j) / 20,
          d = sz * (0.74 + r() * 0.34)
        c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.59)
      }
      c.fill()
    }
    if (layer > 0) {
      for (let i = 0; i < 180; i++) {
        const x = r() * 800,
          y = height(x) + r() * 130
        const hue = r()
        const ink = hue < 0.13 ? '#41416d' : hue < 0.36 ? '#075165' : hue < 0.68 ? '#022637' : base
        garden(c, r, x, y, 18 + r() * 97, r() < 0.88 ? 1 : 0, ink, false)
      }
      for (let j = 0; j < 8; j++) {
        const x = 45 + r() * 550
        garden(c, r, x, height(x) + r() * 23, 18 + 61 * r(), 2, '#0e8e91', true)
      }
    }
    if (layer === 2) {
      garden(c, r, 92, 1010, 316, 1, '#021624', false)
      garden(c, r, 205, 1110, 237, 0, '#055260', false)
      for (let i = 0; i < 80; i++) {
        const x = r() * 710
        garden(
          c,
          r,
          x,
          1180 + r() * 60,
          38 + 190 * r() * Math.exp(-x / 351),
          r() < 0.96 ? 1 : 0,
          '#010c19',
          false,
        )
      }
    }
    c.restore()
  }
  const plane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: texture(c),
      transparent: true,
      opacity: [0.33, 0.68, 0.94][layer],
      depthWrite: false,
    }),
  )
  plane.renderOrder = layer + 1
  return plane
}

function floraTexture() {
  const c = canvas(1536, 256),
    r = seeded(9801)
  for (let i = 0; i < 6; i++) {
    garden(
      c,
      r,
      i * 256 + 128,
      158,
      99,
      i % 3,
      ['#116074', '#065569', '#169e98', '#804e86', '#0b796d', '#7371ee'][i],
      i % 3 === 2,
    )
    garden(c, r, i * 256 + 128, 174, 68, 1, '#062433', false)
  }
  return texture(c)
}

const pos = `varying vec3 tint;
varying vec3 local;
varying vec2 vUv;
uniform float time;
void main(){
  vec3 p=position;
  vUv=uv;
  tint=instanceColor;
#ifdef PLANT
  p.x+=sin(time*1.3+instanceMatrix[3].x)*.055*uv.y;
  vUv.x=(uv.x+tint.r)/6.;
#else
  tint*=.64+.43*dot(normal,normalize(vec3(-.6,.9,.42)));
#endif
  vec4 v=instanceMatrix*vec4(p,1.);
  local=v.xyz;
  gl_Position=projectionMatrix*viewMatrix*v;
}`
const frag = `varying vec3 tint;
varying vec3 local;
varying vec2 vUv;
uniform sampler2D atlas,field;
uniform float time;
void main(){
  float abyss=smoothstep(2080.,3100.,length(local.xy));
#ifdef PLANT
  vec4 c=texture2D(atlas,vUv);
  gl_FragColor=vec4(pow(c.rgb,vec3(.4545))*(1.-abyss*.32),c.a*.88);
#else
  vec2 p=local.xy*.00033;
  float n=texture2D(field,p+time*.00024).r;
  float grain=texture2D(field,p*7.7).r;
  float caustic=exp(-abs(n+.16*grain-.58)*19.);
  vec3 col=tint*(.58+n*.46+grain*.31)+vec3(.02,.07,.07)*caustic;
  gl_FragColor=vec4(mix(col,vec3(.009,.018,.05)+col*.15,abyss),1.);
#endif
}`
export class Reef {
  rocks: T.InstancedMesh
  plants: T.InstancedMesh
  shadows: T.InstancedMesh
  private last = ''
  constructor(scene: T.Scene, field: T.Texture, time: { value: number }) {
    const uniforms = { time, field: { value: field }, atlas: { value: floraTexture() } }
    this.rocks = new T.InstancedMesh(
      new T.DodecahedronGeometry(1, 0),
      new T.ShaderMaterial({ uniforms, vertexShader: pos, fragmentShader: frag }),
      9000,
    )
    this.plants = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: pos,
        fragmentShader: frag,
        defines: { PLANT: 1 },
        transparent: true,
        depthWrite: false,
      }),
      4400,
    )
    this.shadows = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 vUv;void main(){gl_FragColor=vec4(.0,.027,.063,.76*(1.-smoothstep(.0,.5,length(vUv-.5))));}`,
        transparent: true,
        depthWrite: false,
      }),
      1100,
    )
    this.plants.renderOrder = 2
    this.shadows.renderOrder = 1
    for (const obj of [this.shadows, this.rocks, this.plants]) {
      obj.frustumCulled = false
      scene.add(obj)
    }
  }
  move(x: number, y: number, w: number, h: number, q: number) {
    const tile = 400,
      u = Math.floor(x / tile),
      v = Math.floor(y / tile)
    const a = Math.ceil((w * 0.72) / tile) + 1,
      b = Math.ceil((h * 0.72) / tile) + 1
    const id = [u, v, a, b, q].join()
    if (this.last === id) return
    this.last = id
    const m = new T.Object3D(),
      color = new T.Color()
    const { rocks, plants, shadows } = this
    rocks.count = plants.count = shadows.count = 0
    function add(
      mesh: T.InstancedMesh,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz = 1,
      angle = 0,
    ) {
      if (mesh.count >= mesh.instanceMatrix.count) return
      m.position.set(x, y, z)
      m.rotation.set(0, 0, angle)
      m.scale.set(sx, sy, sz)
      m.updateMatrix()
      if (mesh !== shadows) mesh.setColorAt(mesh.count, color)
      mesh.setMatrixAt(mesh.count++, m.matrix)
    }
    for (let i = u - a; i <= u + a; i++)
      for (let j = v - b; j <= v + b; j++) {
        const r = seeded(Math.imul(i, 1801741) ^ Math.imul(j, 71371293) ^ 918251)
        const x = (i + r()) * tile,
          y = (j + r()) * tile,
          region = Math.hypot(x, y)
        const reef = region > 960 && region < 2600
        if (region < 213 || r() < (reef ? 0.07 : 0.26)) continue
        const size = (48 + r() * 80) * (reef ? 1.28 : 1)
        add(shadows, x + 9, y - 22, -150, size * 4.8, size * 3.65)
        for (let k = 0; k < 32; k++) {
          const angle = r() * tau,
            d = Math.sqrt(r()) * size * (k < 11 ? 0.95 : 1.75)
          const px = x + Math.sin(angle) * d,
            py = y + Math.cos(angle) * d * 0.77
          const s = (0.23 + r() * 0.52) * size * (k < 11 ? 1 : 0.13)
          const tint = 0.58 + r() * 0.58
          color.setRGB(0.045 * tint, 0.225 * tint, 0.275 * tint)
          if (k < 12 || q > 0) add(rocks, px, py, -130, s, s * (0.63 + r() * 0.43), s * 0.55, angle)
          if (k < (reef ? 17 : 7)) {
            const len = 43 + r() * 112
            color.setRGB(region > 2600 ? 5 : Math.floor(r() * (reef ? 5 : 2.4)), 0, 0)
            add(plants, px, py, -65, len, len, 1, angle)
          }
        }
      }
    for (const mesh of [rocks, plants, shadows]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
