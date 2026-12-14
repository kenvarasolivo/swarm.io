import * as T from 'three'
import { Batch, Lines } from './batches'
import { Shoals } from './shoals'
import { Reef, coastline } from './reef'
import water from './water.glsl?raw'
import predator from './predator.glsl?raw'
import { clamp, seeded, tau, dist, type School } from './school'
import { mint, gold, danger, type Ocean } from './ocean'

const rng = seeded(407)
const samples = Array.from({ length: 1900 }, () => ({
  u: rng(),
  v: rng(),
  a: rng(),
  b: rng(),
  c: rng(),
  d: rng(),
  e: rng(),
  f: rng(),
}))
const ice = [0.36, 0.94, 1],
  purple = [0.76, 0.49, 1],
  pale = [0.56, 1, 0.96],
  bright = [1, 0.87, 0.54]
const empty = [0, 0, 0, 0]
const planeVertex =
  'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const wrap = (x: number) => x - Math.floor(x)
export class View {
  renderer = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' })
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(42, 1, 1, 15000)
  private time = { value: 0 }
  private noise = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => rng() * 256),
    256,
    256,
    T.RedFormat,
  )
  private uniforms = {
    time: this.time,
    center: { value: new T.Vector2() },
    span: { value: new T.Vector2() },
    school: { value: new T.Vector2() },
    velocity: { value: new T.Vector2() },
    spin: { value: 0 },
    wave: { value: 0 },
    radius: { value: 0 },
    aspect: { value: 1 },
    field: { value: this.noise },
    quality: { value: 2 },
    menu: { value: 1 },
  }
  private monsterUniforms = { time: this.time, rise: { value: 0 }, charge: { value: 0 } }
  private monster = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: this.monsterUniforms,
      vertexShader: planeVertex,
      fragmentShader: predator,
      depthWrite: false,
      transparent: true,
    }),
  )
  private shoals = new Shoals(this.scene, this.time)
  private reef: Reef
  private shores = [0, 1, 2].map(coastline)
  private fish = new Batch(this.scene, 5400, true)
  private dots = new Batch(this.scene, 11500, false)
  private lines = new Lines(this.scene)
  quality = 2
  x = 0
  y = 0
  h = 670
  w = 1000
  aspect = 1
  constructor() {
    const n = this.noise
    n.wrapS = n.wrapT = T.RepeatWrapping
    n.minFilter = n.magFilter = T.LinearFilter
    n.needsUpdate = true
    const base = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.99999,1.);}',
        fragmentShader: water,
        depthWrite: false,
        depthTest: false,
      }),
    )
    base.frustumCulled = false
    base.renderOrder = -10
    this.scene.add(base)
    this.reef = new Reef(this.scene, n, this.time)
    this.monster.renderOrder = 5
    this.scene.add(this.monster, ...this.shores)
    document.body.prepend(this.renderer.domElement)
    this.resize()
  }
  resize() {
    this.aspect = innerWidth / innerHeight
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [0.78, 1.15, 1.75][this.quality],
        Math.sqrt(3600000 / (innerWidth * innerHeight)),
      ),
    )
    this.renderer.setSize(innerWidth, innerHeight)
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
    this.w = this.h * this.aspect
  }
  reset() {
    this.x = this.y = 0
    this.h = 690
    this.w = this.h * this.aspect
  }
  project(x: number, y: number) {
    return { x: ((x - this.x) / this.w + 0.5) * innerWidth, y: (0.5 - (y - this.y) / this.h) * innerHeight }
  }
  private dust(menu: boolean, player?: School) {
    const t = this.time.value
    const n = [410, 825, 1510][this.quality],
      unit = this.h / 850
    for (let i = 0; i < n; i++) {
      const s = samples[i],
        near = i % 8 === 0,
        bubble = i % 53 === 1
      const z = near ? this.h * 0.15 : -this.h * 0.24 * s.a
      const range = 1 - z / (this.h * 1.303)
      const w = this.w * range,
        h = this.h * range
      let x =
        this.x +
        (wrap(
          s.u + (t * (s.b + 0.4) * 3 + Math.sin(t * 0.36 + s.a * 57) * 9 - this.x * (near ? 1.18 : 0.85)) / w,
        ) -
          0.5) *
          w
      let y =
        this.y +
        (wrap(s.v + (t * (s.c + 0.8) * (bubble ? 17 : 3) - this.y * (near ? 1.18 : 0.85)) / h) - 0.5) * h
      if (player) {
        const dx = x - player.x,
          dy = y - player.y
        if (Math.abs(dx) + Math.abs(dy) < player.radius * 3) {
          const k = Math.exp(-Math.hypot(dx, dy) / (player.radius + 6))
          x += k * (dx - dy)
          y += k * (dy + dx)
        }
      }
      const sz = bubble ? s.c * 6 + 2 : near ? 4 + 14 * s.a ** 4 : 1.2 + 3.1 * s.d
      const l =
        (0.5 + 0.5 * Math.sin(1.2 * t + s.e * 40)) * (near ? 0.16 : 0.54) * (menu ? 0.48 + 0.52 * s.u : 0.6)
      this.dots.push(x, y, z, sz * unit, s.f > 0.91 ? gold : ice, bubble ? 3 : 0, l + 0.034)
      if (menu && s.f > 0.975 && (x > this.x - this.w * 0.065 || Math.abs(y - this.y) > 0.33 * this.h))
        this.dots.push(x, y, z, unit * (10 + 12 * s.c), gold, 1, 0.28 + l)
    }
  }
  // An open spiral. The far end flares into a free stream across the lower reef.
  private title(mx: number, my: number) {
    const t = this.time.value
    const small = this.aspect < 1.04
    const scale = small ? Math.min(this.w * 0.89, this.h * 0.62) : Math.min(this.w * 0.655, this.h * 1.055)
    const cx = this.x * 0.48 + (small ? 0 : this.w * 0.205),
      cy = this.y * 0.55 + (small ? this.h * 0.235 : 0)
    this.shores.forEach((s, i) => {
      const h = Math.max(this.h, this.w * 0.5625) * 1.045
      s.scale.set(h * 1.778, h, 1)
      s.position.set(this.x - mx * 4 * i, this.y - (h - this.h) * 0.43 - my * 3 * i, 0)
    })
    const angle = (u: number) => -2.02 + 6.85 * u + 2.35 * u ** 4 + 0.06 * Math.sin(t * 0.43 + u * 5)
    const radial = (u: number) =>
      0.051 +
      0.409 * (1 - u) ** 1.29 +
      0.023 * Math.cos(8 * u + t * 0.36) +
      0.009 * Math.sin(24 * u - t * 0.53)
    const point = (u: number, lane: number, offset: number) => {
      const a = angle(u),
        width = 0.053 + 0.026 * Math.sin(7 * u + 0.31 * t) ** 2
      const r = radial(u) + lane * width * (1 - 0.64 * u) + offset
      return {
        x: cx + scale * (Math.cos(a) * r * 1.05 - 0.39 * Math.exp(-u * 16)),
        y: cy + scale * (Math.sin(a) * r * 0.93 + 0.119 * Math.exp(-u * 14)),
      }
    }
    for (let i = 0; i < 48; i++) {
      const lane = (samples[i].u - 0.5) * 3
      let prev = point(0, lane, 0)
      for (let j = 1; j <= 164; j++) {
        const u = j / 165
        const pt = point(u, lane + 0.19 * Math.sin(u * 19 - i * 32 - t * 0.7), 0)
        const glow = (0.004 + 0.052 * (0.5 + 0.5 * Math.sin(u * 17 + i + t)) ** 4) * Math.sin(u * 3.14)
        this.lines.point(prev.x, prev.y, glow)
        this.lines.point(pt.x, pt.y, glow)
        prev = pt
      }
    }
    for (let i = 0; i < 1160; i++) {
      const s = samples[i]
      const u = wrap(s.u + t * (0.034 + 0.009 * s.a))
      const lane =
        (s.b + s.c + s.d - 1.5) * (s.a < 0.12 ? 3.9 : 1.5) + 0.23 * Math.sin(u * 18 - t * 0.72 + s.a * 6)
      const p = point(u, lane, 0),
        q = point(Math.min(1, u + 0.002), lane, 0)
      const fade = clamp(Math.min(u, 1 - u) * 13)
      const size = (0.0044 + 0.011 * s.e ** 3 + 0.013 * s.f ** 13) * (0.58 + 0.65 * (1 - u)) * scale
      const color = s.f < 0.28 ? ice : mint
      const light = (0.3 + 0.66 * s.e + 0.12 * s.f) * (0.84 + 0.16 * Math.cos(t * 2 + s.u * 93)) * fade
      this.fish.push(
        p.x,
        p.y,
        Math.atan2(q.y - p.y, q.x - p.x),
        size,
        color,
        t * (3 + s.c * 3) + 63 * s.v,
        0.19 + Math.sin(u * 24) * 0.16,
        0.65,
        light,
        empty,
      )
      if (i % 2 === 0) this.dots.push(p.x, p.y, 0, size * 4.8, color, 0, 0.043 * light)
      if (s.c > 0.75)
        this.dots.push(
          p.x + scale * 0.048 * s.b,
          p.y + scale * 0.048 * s.d,
          0,
          scale * 0.0038,
          pale,
          0,
          light,
        )
    }
  }
  private drawSchool(s: School, player: boolean) {
    const t = this.time.value
    if (
      Math.abs(s.x - this.x) > this.w * 0.5 + s.reach + 70 ||
      Math.abs(s.y - this.y) > this.h * 0.5 + s.reach + 70
    )
      return
    const g = s.genes
    const traits = [+g.has('Comet'), +g.has('Ghost'), +g.has('Solar'), +g.has('Abyssal')]
    const spin = s.form === 2
    const color = s.damage > 0.05 ? danger : g.has('Ghost') ? pale : g.has('Electric') ? ice : s.color
    const intensity = player ? 0.91 : 0.72
    if (g.has('Pearl')) {
      this.dots.push(s.cx, s.cy, 0, s.reach * 1.25, [1, 0.43, 0.69], 2, 0.35 + 0.12 * Math.sin(t * 4), 49)
    }
    const size = player ? 11.8 + 7.5 * Math.exp(-s.n / 50) : 13
    for (let i = 0; i < s.n; i++) {
      const f = s.fish[i]
      const l = (0.92 + 0.1 * Math.sin(f.phase * 0.67) + f.flash * 0.4) * intensity
      this.fish.push(
        f.x,
        f.y,
        f.angle,
        size * f.size,
        color,
        f.phase,
        f.bend,
        clamp(Math.hypot(f.vx, f.vy) / 256, 0, 2) + (s.form === 1 ? 0.4 : 0),
        l / (1 + Math.min(f.density, 22) * 0.039),
        traits,
      )
      this.dots.push(f.x, f.y, 0, size * 3.4, color, 0, l * (0.056 + 0.24 / Math.sqrt(s.n)))
      if (player && i % Math.ceil(s.n / 280) === 0 && this.quality > 0) {
        const scale = (s.boost > 0 ? 0.28 : s.form === 1 ? 0.18 : 0.11) * (g.has('Comet') ? 1.4 : 1)
        const length = s.boost > 0 || g.has('Comet') || s.form === 1 ? 10 : 7
        let x = f.x,
          y = f.y
        for (let j = 0; j < length; j++) {
          const idx = (f.cursor + 20 - j * 2) % 20
          const a = f.trail[idx],
            b = f.trail[idx + 1]
          const alpha = scale * (1 - j / length) * clamp(Math.hypot(a - x, b - y) / 7)
          this.lines.point(x, y, alpha)
          this.lines.point(a, b, alpha * 0.9)
          x = a
          y = b
        }
      }
      if (g.has('Prism') && i % 3 === 0) {
        this.dots.push(
          f.x - Math.cos(f.angle) * size * 2,
          f.y - Math.sin(f.angle) * size * 2,
          0,
          s.boost ? 15 : 7,
          i % 2 ? purple : ice,
          1,
          (0.5 + 0.45 * Math.sin(t * 6 + f.phase)) * (s.boost ? 0.95 : 0.5),
        )
      }
      if (g.has('Electric') && i > 0 && Math.sin(t * 7 + f.seed * 13) > 0.77) {
        const b = s.fish[i - 1]
        if (dist(f, b) < 100) {
          const x = (f.x + b.x) * 0.5 + 7 * Math.sin(t * 18),
            y = (f.y + b.y) * 0.5 + 4 * Math.sin(t * 43)
          this.lines.point(f.x, f.y, 0.83)
          this.lines.point(x, y, 0.5)
          this.lines.point(x, y, 0.5)
          this.lines.point(b.x, b.y, 0.83)
        }
      }
    }
    if (spin || g.has('Tidal')) {
      for (let i = 0; i < (spin ? 26 : 6); i++) {
        const radius = s.radius * (0.53 + samples[i].u * 1.73)
        for (let j = 0; j < 90; j++) {
          const a = t * (1.9 + samples[i].v) + i * 2.39 + j * 0.035
          const r = radius * (0.54 + j / 151)
          const light = Math.sin((j / 90) * Math.PI) * (spin ? 0.098 : 0.051)
          this.lines.point(s.x + r * Math.cos(a), s.y + r * Math.sin(a), light)
          this.lines.point(s.x + r * Math.cos(a + 0.036), s.y + r * Math.sin(a + 0.036), light)
        }
      }
    }
    if (s.guard || g.has('Solar')) {
      const r = s.guard ? s.reach + 8 : (0.6 + wrap(t * 0.7)) * s.reach
      this.dots.push(
        s.cx,
        s.cy,
        0,
        r * 1.2,
        s.guard ? mint : gold,
        2,
        s.guard ? 0.61 : 0.3 * (1 - wrap(t * 0.7)),
        65,
      )
    }
  }
  private play(o: Ocean, dt: number) {
    const p = o.predator,
      s = o.player,
      t = this.time.value
    const follow = 1 - Math.exp(-dt * 5.2)
    const h =
      ((544 + Math.sqrt(s.n) * 34 + Math.max(0, s.reach - 225) * 0.86) *
        (1 + (s.boost > 0 ? 0.085 : 0) + o.zoom * 0.18 + (p.active ? 0.18 : 0))) /
      Math.min(1, this.aspect + 0.12)
    this.h += (h - this.h) * (1 - Math.exp(-dt * 1.9))
    this.w = this.h * this.aspect
    this.x += (s.cx + Math.cos(s.heading) * s.speed * 0.16 - this.x) * follow
    this.y += (s.cy + Math.sin(s.heading) * s.speed * 0.16 - this.y) * follow
    this.x += Math.sin(t * 65) * o.impact * 1.1
    this.reef.move(this.x, this.y, this.w, this.h, this.quality)
    const u = this.uniforms
    u.school.value.set(s.x, s.y)
    u.velocity.value.set(Math.cos(s.heading) * s.speed, Math.sin(s.heading) * s.speed)
    u.radius.value = s.radius
    u.wave.value = s.boost
    u.spin.value = +(s.form === 2)
    for (const f of o.food) {
      if (Math.abs(f.x - this.x) > this.w * 0.5 + 40 || Math.abs(f.y - this.y) > this.h * 0.5 + 40) continue
      const pulse = (0.77 + 0.22 * Math.sin(t * 2 + f.phase)) * (f.value > 1 ? 1 : 0.81)
      const y = f.y + Math.cos(t + f.phase) * 2.8
      const color = f.value > 3 ? purple : gold
      const r = (f.value > 3 ? 39 : f.value > 1 ? 29 : 19) * (0.84 + 0.15 * pulse)
      this.dots.push(f.x, y, 0, r * 1.85, color, 0, 0.13 * pulse)
      this.dots.push(f.x, y, 0, r, color, 1, pulse)
      this.dots.push(f.x, y, 0, r * 0.24, bright, 0, 0.8)
      if (f.value > 3)
        for (let i = 0; i < 4; i++)
          this.dots.push(f.x + 12 * Math.cos(t + i * 1.57), y + 12 * Math.sin(t + i * 1.57), 0, 3, pale, 0, 1)
    }
    for (const e of o.effects) {
      const l = e.life / e.max
      this.dots.push(
        e.x,
        e.y,
        0,
        e.size * (e.ring ? 1 - l * l : 1.9),
        e.color,
        e.ring ? 2 : 0,
        l * (e.ring ? 0.46 : 1),
        52,
      )
    }
    for (const r of o.rivals) this.drawSchool(r, false)
    this.drawSchool(s, true)
    this.monster.visible = p.active
    if (p.active) {
      const rise = clamp(Math.min(p.age / 4.7, (10 - p.age) / 2.3))
      this.monster.position.set(
        p.x - Math.cos(p.angle) * 222 * p.size,
        p.y - Math.sin(p.angle) * 222 * p.size,
        -9,
      )
      this.monster.scale.set(1030 * p.size, 806 * p.size, 1)
      this.monster.rotation.z = p.angle
      this.monsterUniforms.rise.value = rise
      this.monsterUniforms.charge.value = clamp(p.age - 3.7)
      if (p.age > 4.15 && p.age < 5.55) {
        for (let j = 0; j < 25; j++)
          this.dots.push(
            p.x + Math.cos(p.angle) * j * 37,
            p.y + Math.sin(p.angle) * j * 37,
            0,
            115 * p.size,
            danger,
            0,
            0.051,
          )
      }
    }
  }
  draw(o: Ocean | null, dt: number, mx: number, my: number) {
    this.time.value += dt
    const menu = !o
    for (const coast of this.shores) coast.visible = menu
    for (const mesh of [this.reef.plants, this.reef.rocks, this.reef.shadows]) mesh.visible = !menu
    this.monster.visible = false
    if (o) this.play(o, dt)
    else {
      this.h = 900
      this.w = this.aspect * this.h
      this.x += (mx * 35 - this.x) * dt * 3
      this.y += (my * 35 - this.y) * dt * 3
      this.title(mx, my)
    }
    if (this.quality > 0) this.shoals.draw(this.time.value, this.x, this.y, this.w, this.h, o?.predator)
    else this.shoals.hide()
    this.dust(menu, o?.player)
    const u = this.uniforms
    u.center.value.set(this.x, this.y)
    u.span.value.set(this.w, this.h)
    u.aspect.value = this.aspect
    u.menu.value = +menu
    u.quality.value = this.quality
    this.camera.position.set(this.x, this.y, this.h / (2 * Math.tan((21 * Math.PI) / 180)))
    this.dots.flush()
    this.fish.flush()
    this.lines.flush()
    this.renderer.render(this.scene, this.camera)
  }
}
