import { School, clamp, dist, limit, rand, tau, levels, mutations, type Gene, type Point } from './school'

export interface Food extends Point {
  value: number
  phase: number
  lock: number
}
export interface Effect extends Point {
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: number[]
  ring: boolean
}
export const mint = [0.16, 1, 0.8],
  gold = [1, 0.66, 0.23],
  danger = [1, 0.16, 0.3]
const colors = [danger, [0.62, 0.39, 1], [1, 0.44, 0.28], [0.29, 0.66, 1], [1, 0.33, 0.6], [0.64, 1, 0.35]]
const names = [
  'Drift',
  'Koi',
  'Echo',
  'Phantom',
  'Nova',
  'Manta',
  'Reef',
  'Tide',
  'Ripple',
  'Sable',
  'Pearl',
  'Nix',
  'Zephyr',
  'Nori',
  'Opal',
  'Current',
  'Mist',
  'Aster',
]
const randomPoint = (r: number) => {
  const a = rand(tau),
    d = Math.sqrt(rand()) * r
  return { x: Math.cos(a) * d, y: Math.sin(a) * d }
}
export class Predator {
  age = -1
  next = 44 + rand(18)
  x = 0
  y = 0
  angle = 0
  size = 1
  get active() {
    return this.age >= 0
  }
  start(s: School) {
    this.age = 0
    this.angle = rand(tau)
    this.size = 0.84 + Math.sqrt(s.n) * 0.03
    this.x = s.cx - Math.cos(this.angle) * 630 * this.size
    this.y = s.cy - Math.sin(this.angle) * 630 * this.size
  }
  update(dt: number, s: School) {
    this.age += dt
    if (this.age < 4.2) this.angle = Math.atan2(s.cy - this.y, s.cx - this.x)
    const approach = clamp((dist(s, this) / this.size - 235) * 1.12, 0, 295)
    const v = (this.age < 4.2 ? approach : this.age < 5.55 ? 34 : this.age < 7.7 ? 530 : 230) * this.size
    this.x += Math.cos(this.angle) * v * dt
    this.y += Math.sin(this.angle) * v * dt
    if (this.age > 10) {
      this.age = -1
      this.next = 24 + rand(32) - Math.min(11, s.n * 0.023)
    }
  }
}
export class Ocean {
  player: School
  rivals: School[] = []
  food: Food[] = []
  effects: Effect[] = []
  private pool: Effect[] = []
  predator = new Predator()
  time = 0
  peak = 5
  consumed = 0
  defeated = 0
  step = 0
  impact = 0
  zoom = 0
  nextStage = 1
  choices: Gene[] = []
  sound: (event: string) => void = () => {}
  message: (text: string) => void = () => {}
  constructor(name: string) {
    this.player = new School(name || 'Drifter', mint, 0, 0, 5, true)
    for (let i = 0; i < names.length; i++) this.rivals.push(this.rival(i, true))
    for (let i = 0; i < 2500; i++) this.seedFood()
    for (let i = 0; i < 220; i++) this.cluster()
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = 86 + i * 14
      this.drop(r * Math.cos(a), r * Math.sin(a), 1)
    }
  }
  private rival(i: number, initial = false) {
    let pt = randomPoint(limit)
    while (dist(this.player, pt) < 950) pt = randomPoint(limit)
    if (initial && i < 3) {
      const a = i * 2.1
      pt = { x: Math.cos(a) * (660 + i * 90), y: Math.sin(a) * (660 + i * 90) }
    }
    const n = initial
      ? [7, 11, 6, 26, 38, 53, 88, 102, 18, 8, 19, 31, 43, 12, 16, 75, 15, 28][i]
      : 6 + Math.floor(rand(Math.min(120, this.peak * 0.63 + 10)))
    return new School(names[i], colors[i % colors.length], pt.x, pt.y, n)
  }
  private seedFood() {
    const pt = randomPoint(limit + 90)
    const d = Math.hypot(pt.x, pt.y)
    if (d > 105) this.drop(pt.x, pt.y, rand() < (d > 2520 ? 0.082 : 0.021) ? 5 : 1)
  }
  private cluster() {
    let pt = randomPoint(2490)
    if (Math.hypot(pt.x, pt.y) < 220) return
    for (let j = 0; j < 7; j++) {
      const p = randomPoint(56)
      this.drop(pt.x + p.x, pt.y + p.y, j === 0 ? 3 : 1)
    }
  }
  private drop(x: number, y: number, value: number, lock = 0) {
    this.food.push({ x, y, value, phase: rand(tau), lock })
  }
  burst(p: Point, color: number[], size = 65, num = 9) {
    for (let i = 0; i <= num; i++) {
      const item = this.pool.pop() ?? ({} as Effect)
      const a = rand(tau),
        v = rand(110) + 16
      item.x = p.x
      item.y = p.y
      item.ring = !i
      item.color = color
      item.max = item.life = i ? 0.33 + rand(0.55) : 0.55
      item.vx = i ? Math.cos(a) * v : 0
      item.vy = i ? Math.sin(a) * v : 0
      item.size = i ? rand(4) + 1 : size
      this.effects.push(item)
    }
  }
  formation(i: number) {
    const s = this.player
    if (s.form === i) return
    s.form = i
    this.sound('form')
    this.burst(s, mint, s.radius * 2 + 38)
  }
  split() {
    const s = this.player
    if (s.n < 2 && !s.split) return
    s.split = !s.split
    this.sound('split')
    this.burst(s, mint, s.radius * 2 + 60, 22)
    this.message(s.split ? 'Twin currents' : 'Reunited')
  }
  boost() {
    const s = this.player
    if (s.cooldown > 0) return
    s.boost = 0.88
    s.cooldown = s.boostDelay
    this.sound('boost')
    this.burst(s, mint, 120)
  }
  evolve(g: Gene) {
    if (!this.choices.includes(g)) return
    this.player.genes.add(g)
    this.choices = []
    this.sound('evolve')
    this.zoom = 1
    this.burst(this.player, [0.66, 0.47, 1], 300, 38)
    this.message(g + ' evolved')
  }
  private think(s: School, others: School[]) {
    s.brain = 0.34 + rand(0.53)
    let target: Point | undefined,
      score = 0,
      flee = false
    const predator = this.predator
    if (predator.active && dist(s, predator) < 480 * predator.size) {
      target = predator
      flee = true
      score = 100
    }
    for (const t of others) {
      if (t === s || !t.n || (t.player && this.time < 6)) continue
      const d = dist(s, t)
      if (d > 440 + s.radius) continue
      const threat = t.n > s.n * 1.12 || s.recovery > 0
      const weight = (threat ? 1.8 : s.n > t.n * 1.15 ? s.personality * 1.5 : 0) * (1 - d / (480 + s.radius))
      if (weight > score && weight > 0.22) {
        score = weight
        target = t
        flee = threat
      }
    }
    if (target) {
      s.state = flee ? (s.recovery ? 'recover' : 'escape') : 'hunt'
      s.tx = flee ? s.x + (s.x - target.x) * 4 : target.x
      s.ty = flee ? s.y + (s.y - target.y) * 4 : target.y
      if (flee && Math.hypot(s.tx, s.ty) > limit) {
        s.tx = s.x * 0.68
        s.ty = s.y * 0.68
      }
      if (rand() < 0.4) s.form = flee ? 2 : 1
      if (flee && s.cooldown <= 0) {
        s.boost = 0.74
        s.cooldown = 6
      }
    } else {
      let best = 290
      for (const f of this.food) {
        if (Math.abs(f.x - s.x) > 320 || Math.abs(f.y - s.y) > 320 || f.lock > 0) continue
        const d = dist(f, s) / Math.sqrt(f.value)
        if (d < best) {
          best = d
          target = f
        }
      }
      if (target && rand() < 0.88) {
        s.state = 'feed'
        s.tx = target.x
        s.ty = target.y
      } else if (s.state !== 'drift' || Math.hypot(s.tx - s.x, s.ty - s.y) < 55 || rand() < 0.18) {
        const p = randomPoint(limit)
        s.state = 'drift'
        s.tx = p.x
        s.ty = p.y
      }
      if (rand() < 0.32) s.form = rand() < 0.67 ? 0 : Math.floor(rand(4))
    }
    s.tx += rand(50) - 25
    s.ty += rand(50) - 25
  }
  private eat(s: School, i: number, show: boolean) {
    const f = this.food[i]
    if (show) this.burst(f, f.value > 3 ? [0.75, 0.52, 1] : gold, 32, 4)
    if (s.player) {
      this.consumed++
      this.sound('food')
    }
    s.growth += (f.value * (s.genes.has('Solar') ? 1.4 : 1)) / (s.player ? 1 + Math.min(s.n / 162, 2.4) : 2.4)
    while (s.growth >= 1) {
      s.growth--
      if (s.n < (s.player ? 1200 : 325)) s.add()
    }
    this.food[i] = this.food[this.food.length - 1]
    this.food.pop()
  }
  private feed(s: School, near: boolean) {
    const radius = (s.genes.has('Abyssal') ? 100 : 50) * (s.form === 3 ? 1.36 : 1)
    const bound = s.reach + radius
    for (let i = this.food.length - 1; i >= 0; i--) {
      const f = this.food[i]
      if (Math.abs(s.x - f.x) > bound || Math.abs(s.y - f.y) > bound || f.lock > 0) continue
      if (!near) {
        if (dist(f, s) < s.radius + 12) this.eat(s, i, false)
        continue
      }
      const j = s.nearest(f.x, f.y, radius)
      if (j < 0) continue
      const b = s.fish[j],
        d = dist(b, f)
      if (d < 14) this.eat(s, i, true)
      else {
        const pull = clamp((1.1 - d / radius) * 0.33, 0.06, 0.36)
        f.x += (b.x - f.x) * pull
        f.y += (b.y - f.y) * pull
      }
    }
  }
  private strength(s: School, t: School, i: number) {
    const f = s.fish[i]
    const facing =
      ((t.x - s.x) * Math.cos(s.heading) + (t.y - s.y) * Math.sin(s.heading)) / Math.max(1, dist(t, s))
    const surround = (s.split || s.form === 3) && dist(s, t) < s.radius * 1.65 && s.n > t.n * 0.85
    const form =
      s.form === 1
        ? 1 + 0.55 * Math.max(0, facing)
        : s.form === 2
          ? s.genes.has('Tidal')
            ? 1.72
            : 1.35
          : s.form === 3
            ? 0.8
            : 1
    return (
      (3 + Math.sqrt(s.n) + Math.min(7, f.density) * 0.68) *
      form *
      (1 + s.speed * 0.00065) *
      (s.guard ? 1.48 : 1) *
      (surround ? 1.65 : 1) *
      (s.genes.has('Electric') ? 1.3 : 1)
    )
  }
  private lose(s: School, i: number, attacker?: School) {
    const f = s.fish[i]
    s.fish[i] = s.fish[s.n - 1]
    s.fish.pop()
    s.index()
    s.recovery = 2.6
    s.damage = attacker ? clamp(0.17 - s.n * 0.001, 0.055, 0.17) : 0.12
    if (s.player) {
      if (this.impact < 0.78) this.sound('hit')
      this.impact = 0.85
    }
    if (dist(this.player, f) < 1400) this.burst(f, s.player ? danger : s.color, 46)
    if (attacker) this.drop(f.x + rand(24) - 12, f.y + rand(24) - 12, 1, 0.42)
    if (!s.n) {
      if (attacker?.player) {
        this.defeated++
        this.message(s.name + ' scattered')
        this.sound('evolve')
      }
      for (let j = 0; j < 9; j++) {
        const v = randomPoint(56)
        this.drop(f.x + v.x, f.y + v.y, 2, 0.1)
      }
    }
  }
  private fight(a: School, b: School) {
    if (!a.n || !b.n || dist(a, b) > a.reach + b.reach + 28 || (this.time < 6 && (a.player || b.player)))
      return
    let best = 24,
      ai = -1,
      bi = -1
    for (let i = 0; i < a.n; i++) {
      const f = a.fish[i],
        j = b.nearest(f.x, f.y, best)
      if (j < 0) continue
      best = dist(f, b.fish[j])
      ai = i
      bi = j
    }
    if (ai < 0) return
    const strength = this.strength(a, b, ai) - this.strength(b, a, bi) + rand(2) - 1
    const loser = strength < 0 ? a : b,
      winner = loser === a ? b : a
    if (loser.damage <= 0) {
      this.lose(loser, loser === a ? ai : bi, winner)
      // Peel off a few more exposed swimmers on a strong, close pass.
      let bites = Math.min(5, Math.floor(Math.abs(strength) / 9))
      while (bites-- > 0 && loser.n > 2) {
        const at = winner.fish[winner === a ? ai : bi]
        const j = loser.nearest(at.x, at.y, 33)
        if (j < 0) break
        this.lose(loser, j, winner)
      }
      if (winner.player) this.sound('strike')
    }
  }
  update(dt: number) {
    this.time += dt
    this.step++
    this.impact = Math.max(0, this.impact - 3 * dt)
    this.zoom = Math.max(0, this.zoom - dt * 0.72)
    const s = this.player,
      p = this.predator
    if (!p.active) {
      p.next -= dt * (dist(s, { x: 0, y: 0 }) > 2450 ? 1.65 : 1) * (s.genes.has('Ghost') ? 0.56 : 1)
      if (p.next <= 0) {
        p.start(s)
        this.sound('warning')
      }
    } else p.update(dt, s)
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const b = this.effects[i]
      b.life -= dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.life <= 0) {
        this.pool.push(b)
        this.effects[i] = this.effects[this.effects.length - 1]
        this.effects.pop()
      }
    }
    const schools = [s, ...this.rivals]
    const active: School[] = []
    for (let i = 0; i < schools.length; i++) {
      const t = schools[i]
      if (!t.n) {
        if (i) this.rivals[i - 1] = this.rival(i - 1)
        continue
      }
      const near = !i || dist(s, t) < 1650
      if (!near && (this.step + i) % 8) continue
      const tick = near ? dt : dt * 8
      if (i && (t.brain -= tick) <= 0) this.think(t, schools)
      t.steer(tick, this.time, near)
      if (near) active.push(t)
      if (!near || this.step % 2 === 0) this.feed(t, near)
      if (p.age > 5.5 && p.age < 7.8 && t.damage <= 0 && dist(t, p) < t.reach + 85 * p.size) {
        const hits = Math.max(
          1,
          Math.ceil(t.n * (t.guard ? 0.039 : 0.078) * (t.genes.has('Pearl') ? 0.5 : 1)),
        )
        for (let k = 0; k < hits && t.n; k++) {
          const j = t.nearest(p.x, p.y, 72 * p.size)
          if (j < 0) break
          this.lose(t, j)
        }
      }
    }
    if (this.step % 4 === 0) {
      for (let i = 0; i < active.length; i++)
        for (let j = i + 1; j < active.length; j++) this.fight(active[i], active[j])
      for (const f of this.food) if (f.lock > 0) f.lock -= dt * 4
      if (this.food.length < 4050) {
        if (rand() < (this.food.length < 3000 ? 0.55 : 0.095)) this.cluster()
        else this.seedFood()
      }
    }
    this.peak = Math.max(this.peak, s.n)
    if (s.n >= levels[this.nextStage]) {
      this.nextStage++
      const available = (Object.keys(mutations) as Gene[]).filter((g) => !s.genes.has(g))
      while (available.length && this.choices.length < 3)
        this.choices.push(available.splice(Math.floor(rand(available.length)), 1)[0])
      this.sound('evolve')
    }
  }
}
