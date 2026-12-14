export const tau = Math.PI * 2
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const rand = (a = 1) => Math.random() * a
export const delta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const limit = 3400
export const forms = ['Flow', 'Spear', 'Vortex', 'Eclipse']
export const stages = ['Hatchling', 'School', 'Shoal', 'Swarm', 'Tempest', 'Leviathan', 'Maelstrom']
export const levels = [5, 20, 50, 100, 250, 500, 1000]
export function stage(n: number) {
  return levels.reduce((v, k, i) => (n >= k ? i : v), 0)
}
export const mutations = {
  Pearl: ['A protective shell', 'A soft pink shield halves losses to predator bites.'],
  Prism: ['A refracted wake', 'Boost every 2.5 seconds and shed a shimmering wake.'],
  Comet: ['A trail of starlight', 'Boost 35% faster with longer, brighter tails.'],
  Ghost: ['A translucent veil', 'Pale membranes help you evade predators more often.'],
  Electric: ['An arc of energy', 'Linked swimmers gain 30% more strength in combat.'],
  Abyssal: ['Violet tendrils', 'Draw nutrients in from twice as far away.'],
  Solar: ['A heart of gold', 'Each nutrient gives 40% more growth.'],
  Tidal: ['A spiral current', 'Turn faster and strengthen your Vortex defense.'],
}
export type Gene = keyof typeof mutations
export type Point = { x: number; y: number }
export function dist(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
export function seeded(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export class Fish {
  vx = 0
  vy = 0
  angle = rand(tau)
  bend = 0
  phase = rand(tau)
  flash = 0
  size = 0.8 + rand(0.4)
  response = 0.78 + rand(0.44)
  seed = rand(tau)
  next = -1
  density = 0
  trail = new Float32Array(20)
  cursor = 0
  constructor(
    public x: number,
    public y: number,
  ) {
    for (let i = 0; i < 20; i += 2) {
      this.trail[i] = x
      this.trail[i + 1] = y
    }
  }
  remember() {
    this.cursor = (this.cursor + 2) % 20
    this.trail[this.cursor] = this.x
    this.trail[this.cursor + 1] = this.y
  }
}
const key = (x: number, y: number) => x + y * 4096
export class School {
  fish: Fish[] = []
  grid = new Map<number, number>()
  genes = new Set<Gene>()
  form = 0
  split = false
  guard = false
  boost = 0
  cooldown = 0
  heading = 0
  speed = 0
  flow = 0
  orbit = 0
  radius = 0
  reach = 0
  cx: number
  cy: number
  tx: number
  ty: number
  damage = 0
  growth = 0
  recovery = 0
  brain = 0
  state = 'drift'
  personality = rand()
  private pathX = new Float32Array(128)
  private pathY = new Float32Array(128)
  private head = 0
  private sample = 0
  get boostDelay() {
    return this.genes.has('Prism') ? 2.5 : 4
  }
  get n() {
    return this.fish.length
  }
  constructor(
    public name: string,
    public color: number[],
    public x: number,
    public y: number,
    n: number,
    public player = false,
  ) {
    this.tx = this.cx = x
    this.ty = this.cy = y
    this.pathX.fill(x)
    this.pathY.fill(y)
    for (let i = 0; i < n; i++) this.add(true)
    this.reach = 30 + Math.sqrt(n) * 10
    this.index()
  }
  add(spawn = false) {
    const src = spawn || !this.n ? this : this.fish[Math.floor(rand(this.n))]
    const a = spawn ? this.n * 2.4 : rand(tau),
      r = spawn ? Math.sqrt(this.n) * (this.player && this.n < 5 ? 17 : 13) : 7
    const f = new Fish(src.x + Math.cos(a) * r, src.y + Math.sin(a) * r)
    f.angle = spawn ? a + 1.57 : (src as Fish).angle
    if (!spawn) {
      f.vx = (src as Fish).vx || 0
      f.vy = (src as Fish).vy || 0
      f.flash = 1
    }
    this.fish.push(f)
  }
  index() {
    this.grid.clear()
    for (let i = 0; i < this.n; i++) {
      const f = this.fish[i],
        k = key(Math.floor(f.x / 32), Math.floor(f.y / 32))
      f.next = this.grid.get(k) ?? -1
      this.grid.set(k, i)
    }
  }
  nearest(x: number, y: number, r: number) {
    let best = -1,
      d = r * r
    for (let u = Math.floor((x - r) / 32); u <= Math.floor((x + r) / 32); u++)
      for (let v = Math.floor((y - r) / 32); v <= Math.floor((y + r) / 32); v++) {
        for (let i = this.grid.get(key(u, v)) ?? -1; i >= 0;) {
          const f = this.fish[i],
            dd = (x - f.x) ** 2 + (y - f.y) ** 2
          if (dd < d) {
            best = i
            d = dd
          }
          i = f.next
        }
      }
    return best
  }
  steer(dt: number, time: number, near = true) {
    this.boost = Math.max(0, this.boost - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.damage = Math.max(0, this.damage - dt)
    this.recovery = Math.max(0, this.recovery - dt)
    const n = this.n,
      root = Math.sqrt(n),
      spear = this.form === 1,
      spin = this.form === 2,
      ring = this.form === 3
    const agile = this.genes.has('Tidal') ? 1.38 : 1
    const dx = this.tx - this.x,
      dy = this.ty - this.y,
      d = Math.hypot(dx, dy)
    const angle = d > 2 ? delta(this.heading, Math.atan2(dy, dx)) : 0
    const turn = ((spear ? 3.7 : 8.6) * agile * dt) / (1 + 0.012 * root)
    this.heading += clamp(angle, -turn, turn)
    const fx = Math.cos(this.heading),
      fy = Math.sin(this.heading)
    const max =
      (this.player ? 222 : 120 + this.personality * 64) *
      (spear ? 1.26 : spin ? 0.8 : 1) *
      (this.guard ? 0.62 : 1) *
      (this.boost > 0 ? (this.genes.has('Comet') ? 2.9 : 2.15) : 1)
    this.speed +=
      (Math.min(Math.max(0, d - 2) * 3, max) * clamp(1.3 - Math.abs(angle) * 0.44, 0.15, 1) - this.speed) *
      (1 - Math.exp(-dt * 9))
    const ox = this.x,
      oy = this.y
    this.x += fx * this.speed * dt
    this.y += fy * this.speed * dt
    const edge = Math.hypot(this.x, this.y)
    if (edge > limit) {
      this.x *= limit / edge
      this.y *= limit / edge
    }
    this.head = (this.head + 1) & 127
    this.pathX[this.head] = this.x
    this.pathY[this.head] = this.y
    if (!near) {
      for (const f of this.fish) {
        f.x += this.x - ox
        f.y += this.y - oy
      }
      this.cx += this.x - ox
      this.cy += this.y - oy
      return
    }
    this.flow += (clamp(this.speed / 200) - this.flow) * (1 - Math.exp(-dt * 4))
    const motion = this.flow
    const rad = (this.radius =
      (15 + root * 8 + 11 * Math.exp(-n / 28)) * (this.split ? 0.76 : 1) * (this.guard ? 0.56 : 1))
    this.orbit += dt * (spin ? 2.3 / (1 + root * 0.04) : ring ? 0.62 : 0.54)
    let sumX = 0,
      sumY = 0,
      far = 0
    this.index()
    this.sample = (this.sample + 1) % 3
    for (let i = 0; i < n; i++) {
      const f = this.fish[i],
        gx = Math.floor(f.x / 32),
        gy = Math.floor(f.y / 32)
      let sx = 0,
        sy = 0,
        ax = 0,
        ay = 0,
        count = 0,
        cohereX = 0,
        cohereY = 0
      const space = (this.guard ? 8 : spear ? 13 : 16 + 7 * Math.exp(-n / 36)) * f.size
      for (let u = gx - 1; u <= gx + 1; u++)
        for (let v = gy - 1; v <= gy + 1; v++) {
          for (let j = this.grid.get(key(u, v)) ?? -1; j >= 0;) {
            const g = this.fish[j]
            j = g.next
            const x = f.x - g.x,
              y = f.y - g.y,
              dd = x * x + y * y
            if (g === f || dd > 980) continue
            if (dd < space * space) {
              const w = space / Math.sqrt(dd + 0.01) - 1
              sx += x * w
              sy += y * w
            }
            ax += g.vx
            ay += g.vy
            cohereX -= x
            cohereY -= y
            count++
          }
        }
      f.density = count
      const q = (i + 0.5) / n,
        seed = f.seed,
        r = Math.sqrt(q),
        side = this.split ? (i % 2 ? 1 : -1) : 0
      const drift = Math.sin(time * 1.83 + seed) * 4
      let tx = this.x,
        ty = this.y
      if (spin || ring) {
        // Three loose spiral arms that flex without winding tighter over time.
        const a =
          spin && n > 30
            ? (i * tau) / 3 + this.orbit - 4.8 * r + 0.36 * Math.sin(this.orbit * 0.8 + seed) + seed * 0.19
            : i * 2.39996 + this.orbit + seed * 0.07
        const reach = ring ? rad * (1.85 + 0.34 * q) + 25 : rad * (0.37 + 1.47 * r)
        tx += Math.cos(a) * (reach + drift)
        ty += Math.sin(a) * (reach + drift)
      } else {
        const a = i * 2.39996 + this.orbit + seed * 0.15
        const len = rad * (spear ? 3.65 : 2.6)
        const delay = Math.floor(q * Math.min(116, len / (Math.max(180, this.speed) * dt)))
        const past = (this.head - delay) & 127
        if (spear) {
          const along = (0.4 - q) * len
          const width = (seed / Math.PI - 1) * rad * (0.13 + 0.73 * q)
          tx += fx * along - fy * width
          ty += fy * along + fx * width
        } else {
          const lateral =
            rad *
            ((seed / Math.PI - 1) * (0.35 + 0.41 * Math.sin(q * Math.PI)) +
              0.16 * Math.sin(time * 1.6 - q * 6.28))
          tx +=
            Math.cos(a) * r * rad * (1 - motion) +
            motion * (this.pathX[past] - this.x + fx * len * 0.32 - fy * lateral)
          ty +=
            Math.sin(a) * r * rad * (1 - motion) +
            motion * (this.pathY[past] - this.y + fy * len * 0.32 + fx * lateral)
        }
      }
      const offset = side * ((ring ? 2.2 : 1.32) * rad + 32 + drift)
      tx -= fy * offset
      ty += fx * offset
      tx += Math.cos(seed + time * 1.2) * 6
      ty += drift
      const spring = (spin ? 8.5 : spear ? 6 : 4.7) * agile * f.response
      const sep = spin ? 5 : 9
      const follow = this.speed * (0.76 + 0.18 * f.response)
      let vx = (tx - f.x) * spring + fx * follow + sx * sep,
        vy = (ty - f.y) * spring + fy * follow + sy * sep
      if (count) {
        const k = spin || ring ? 0.08 : 0.18
        vx += (ax / count - f.vx) * k + (cohereX / count) * 0.75
        vy += (ay / count - f.vy) * k + (cohereY / count) * 0.75
      }
      const response = 1 - Math.exp(-dt * (spin ? 11 : 7) * f.response * agile)
      const cap = Math.min(1, (max + 140 + rad * (spin ? 3 : 1)) / Math.max(1, Math.hypot(vx, vy)))
      f.vx += (vx * cap - f.vx) * response
      f.vy += (vy * cap - f.vy) * response
      const vel = Math.hypot(f.vx, f.vy)
      const turnAngle = vel > 3 ? delta(f.angle, Math.atan2(f.vy, f.vx)) : 0
      f.angle += turnAngle * (1 - Math.exp(-dt * 11))
      f.bend += (clamp(turnAngle, -1, 1) - f.bend) * (1 - Math.exp(-dt * 7))
      f.phase += dt * (4 + vel * 0.032) * f.response
      f.flash = Math.max(0, f.flash - dt * 2)
      if (this.player && !this.sample) f.remember()
      f.x += f.vx * dt
      f.y += f.vy * dt
      sumX += f.x
      sumY += f.y
      far = Math.max(far, (f.x - this.x) ** 2 + (f.y - this.y) ** 2)
    }
    this.reach = Math.sqrt(far) + 12
    this.cx = sumX / n
    this.cy = sumY / n
  }
}
