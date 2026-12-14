import './style.css'
import { View } from './view'
import { icon } from './icons'
import { Sound } from './audio'
import { Ocean } from './ocean'
import { forms, levels, mutations, stage, stages, clamp, type Gene } from './school'

const $ = (id: string) => document.getElementById(id)!
const panel = $('panel'),
  hud = $('hud'),
  pointer = $('pointer'),
  nameField = $('name') as HTMLInputElement
document.querySelectorAll<HTMLElement>('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon!)))
const audio = new Sound()
const view = new View()
let best = 0
try {
  const prefs = JSON.parse(localStorage.getItem('swarm.v1') || '{}')
  nameField.value = prefs.name || ''
  view.quality = prefs.quality ?? (navigator.hardwareConcurrency <= 4 ? 1 : 2)
  audio.volume = prefs.volume ?? 0.48
  audio.muted = prefs.muted ?? false
  best = prefs.best || 0
} catch {}
function save() {
  try {
    localStorage.setItem(
      'swarm.v1',
      JSON.stringify({
        name: nameField.value,
        quality: view.quality,
        volume: audio.volume,
        muted: audio.muted,
        best,
      }),
    )
  } catch {}
}
function sync() {
  $('sound').innerHTML = icon(audio.muted ? 'off' : 'on')
  $('sound').setAttribute('aria-pressed', String(!audio.muted))
  $('record').textContent = best ? 'Personal best · ' + best : ''
  audio.update()
}
sync()
view.resize()
function mute() {
  audio.muted = !audio.muted
  sync()
  save()
}
$('sound').onclick = mute
type Mode = 'menu' | 'play' | 'pause' | 'settings' | 'help' | 'evolve' | 'over'
let mode: Mode = 'menu',
  back: Mode = 'menu'
let ocean: Ocean | null = null
let mx = 0,
  my = 0,
  toastUntil = 0,
  dirty = true,
  lastRank = -1,
  hasMoved = false
let lastHints = ''
let last = performance.now(),
  accum = 0
const step = 1 / 60
const labels = Array.from({ length: 18 }, () => {
  const el = document.createElement('span')
  $('labels').appendChild(el)
  return el
})
const buttons = forms.map((form, i) => {
  const button = document.createElement('button')
  button.innerHTML = icon(form) + '<span>' + form + '</span><kbd>' + (i + 1) + '</kbd>'
  button.onclick = () => {
    if (mode === 'play') {
      ocean!.formation(i)
      button.blur()
    }
  }
  $('formation').appendChild(button)
  return button
})
function toast(text: string) {
  $('toast').textContent = text
  toastUntil = ocean!.time + 1.85
}
function show(next: Mode) {
  mode = next
  dirty = true
  accum = 0
  $('menu').hidden = !!ocean
  $('hud').hidden = mode !== 'play'
  document.body.classList.toggle('playing', mode === 'play')
  $('tools').hidden = mode !== 'menu' && mode !== 'play'
  $('overlay').hidden = mode === 'menu' || mode === 'play'
  $('menu').inert = !$('overlay').hidden
  if (ocean) ocean.player.guard = false
  if (next === 'play') {
    mx = my = 0
    hasMoved = false
  }
  if ($('overlay').hidden) {
    panel.replaceChildren()
    return
  }
  const close = () => show(mode === 'pause' ? 'play' : back)
  panel.className = mode
  const heading = (title: string) => `<h2 id="heading">${title}</h2>`
  const cross = `<button id="close" aria-label="Close">${icon('close')}</button>`
  if (mode === 'settings') {
    panel.innerHTML =
      cross +
      heading('Settings') +
      `
      <label class="volume">Volume <output></output></label>
      <input id="volume" aria-label="Volume" type="range" min="0" max="100">
      <p>Graphics quality</p><div class="quality"><button>Low</button><button>Medium</button><button>High</button></div>
      <button id="toggle"></button><button class="primary" id="done">Done</button>`
    const volume = $('volume') as HTMLInputElement
    volume.value = String(Math.round(audio.volume * 100))
    function refresh() {
      panel.querySelector('output')!.textContent = volume.value + '%'
      $('toggle').innerHTML = icon(audio.muted ? 'off' : 'on') + (audio.muted ? 'Sound off' : 'Sound on')
      panel
        .querySelectorAll('.quality button')
        .forEach((el, i) => el.classList.toggle('active', i === view.quality))
    }
    volume.oninput = () => {
      audio.volume = +volume.value / 100
      audio.muted = !audio.volume
      sync()
      refresh()
      save()
    }
    $('toggle').onclick = () => {
      mute()
      refresh()
    }
    panel.querySelectorAll<HTMLButtonElement>('.quality button').forEach(
      (el, i) =>
        (el.onclick = () => {
          view.quality = i
          view.resize()
          dirty = true
          refresh()
          save()
        }),
    )
    refresh()
    $('done').onclick = close
  }
  if (mode === 'pause') {
    panel.innerHTML =
      cross +
      heading('Paused') +
      '<button class="primary" id="resume">Resume</button><button id="guide">How to play</button><button id="tune">Settings</button><button id="leave">End dive</button>'
    $('resume').onclick = close
    $('leave').onclick = finish
    $('guide').onclick = () => openPage('help')
    $('tune').onclick = () => openPage('settings')
  }
  if (mode === 'help') {
    panel.innerHTML =
      cross +
      heading('How to play') +
      `
      <p class="intro">Follow your cursor. Feed on golden plankton and surround smaller schools. Every swimmer is a life.</p>
      <dl><dt>Boost</dt><dd>Left click or Shift</dd><dt>Guard</dt><dd>Hold right click</dd><dt>Split or regroup</dt><dd>Space</dd><dt>Pause · Sound</dt><dd>Esc · M</dd></dl>
      <div class="guide">${forms.map((f, i) => `<div>${icon(f)} <b>${i + 1} · ${f}</b><span>${['Swim freely', 'Strike head-on', 'Defend in a spiral', 'Gather more food'][i]}</span></div>`).join('')}</div>
      <button class="primary" id="done">Got it</button>`
    $('done').onclick = close
  }
  if (mode === 'evolve' && ocean) {
    const choices = ocean.choices
    const colors: Record<Gene, string> = {
      Abyssal: '#bf92ff',
      Solar: '#ffda7d',
      Ghost: '#c2e0ff',
      Electric: '#78fbff',
      Tidal: '#59ffca',
      Comet: '#ffa788',
      Pearl: '#ff9db7',
      Prism: '#a8a4ff',
    }
    panel.innerHTML =
      `<div class="sub">${stages[ocean.nextStage - 1]} · ${ocean.player.n} swimmers</div>` +
      heading('Choose a mutation') +
      `
      <div id="choices">${choices
        .map(
          (g, i) => `<button style="--gene:${colors[g]}">
      <i>${icon(g)}</i><strong>${g}</strong><em>${mutations[g][0]}</em><span>${mutations[g][1]}</span>
      </button>`,
        )
        .join('')}</div>`
    panel.querySelectorAll<HTMLButtonElement>('#choices button').forEach((el, i) => {
      el.onclick = () => choose(choices[i])
    })
  }
  if (mode === 'over' && ocean) {
    const t = Math.floor(ocean.time)
    panel.innerHTML =
      `<img class="endmark" src="./mark.svg" alt="">` +
      heading('Dive complete') +
      `
      <div class="total">${ocean.peak}</div><div class="sub">Peak population</div>
      <dl><dt>Survival time</dt><dd>${Math.floor(t / 60)}m ${t % 60}s</dd>
      <dt>Nutrients</dt><dd>${ocean.consumed}</dd><dt>Rivals defeated</dt><dd>${ocean.defeated}</dd>
      <dt>Stage</dt><dd>${stages[stage(ocean.peak)]}</dd><dt>Personal best</dt><dd>${best}</dd></dl>
      <button class="primary" id="again">Dive Again ${icon('go')}</button><button id="home">Main menu</button>`
    $('again').onclick = begin
    $('home').onclick = () => {
      ocean = null
      view.reset()
      sync()
      show('menu')
    }
  }
  if ($('close')) $('close').onclick = close
}
function openPage(page: 'settings' | 'help') {
  back = mode
  show(page)
}
$('help').onclick = () => openPage('help')
$('settings').onclick = () => openPage('settings')
function choose(g: Gene) {
  ocean!.evolve(g)
  show('play')
}
function begin() {
  nameField.blur()
  audio.start()
  audio.play('form')
  ocean = new Ocean(nameField.value.trim())
  ocean.sound = (e) => audio.play(e)
  ocean.message = toast
  mx = my = 0
  hasMoved = false
  toastUntil = 0
  lastRank = -1
  view.reset()
  show('play')
  save()
}
function finish() {
  audio.play('over')
  save()
  show('over')
}
$('dive').onsubmit = (e) => {
  e.preventDefault()
  begin()
}
function ranks(o: Ocean) {
  const rank = $('ranks')
  const board = [o.player, ...o.rivals].sort((a, b) => b.n - a.n)
  rank.replaceChildren()
  board.forEach((s, i) => {
    if (i > 3 && !s.player) return
    const row = document.createElement('div')
    row.innerHTML = '<small>' + (i + 1) + '</small><span></span><b>' + s.n + '</b>'
    row.children[1].textContent = s.name
    if (s.player) row.className = 'you'
    rank.appendChild(row)
  })
}
function updateHud(o: Ocean) {
  const s = o.player,
    level = stage(s.n)
  $('count').textContent = String(s.n)
  $('stage').textContent = stages[level]
  const progress =
    (s.n + s.growth - levels[level]) / ((levels[level + 1] ?? levels[level] + 1) - levels[level])
  ;(document.querySelector('.track div') as HTMLElement).style.width =
    (level === 6 ? 100 : clamp(progress) * 100) + '%'
  const d = Math.hypot(s.x, s.y)
  $('region').textContent = d > 2600 ? 'The Abyss' : d > 1050 ? 'The Reef' : 'The Lagoon'
  buttons.forEach((button, i) => button.classList.toggle('active', i === s.form))
  const hints =
    '<span>Shift</span> ' +
    (s.cooldown > 0 ? s.cooldown.toFixed(1) + 's' : 'Boost') +
    ' <span>RMB</span> ' +
    (s.guard ? 'Guarding' : 'Guard') +
    ' <span>Space</span> ' +
    (s.split ? 'Regroup' : 'Split')
  if (hints !== lastHints) {
    $('hints').innerHTML = hints
    lastHints = hints
  }
  pointer.style.left = (mx + 0.5) * 100 + '%'
  pointer.style.top = (0.5 - my) * 100 + '%'
  pointer.style.setProperty('--ready', (1 - s.cooldown / s.boostDelay) * 360 + 'deg')
  pointer.hidden = !hasMoved
  $('toast').style.opacity = String(clamp((toastUntil - o.time) * 3))
  if (o.time - lastRank > 0.28 || document.querySelector('#ranks .you b')?.textContent !== String(s.n)) {
    ranks(o)
    lastRank = o.time
  }
  o.rivals.forEach((r, i) => {
    const el = labels[i],
      p = view.project(r.cx, r.cy + r.radius + 22)
    const corner = p.y < 168 && (p.x < 205 || p.x > innerWidth - 225)
    el.hidden = p.x < 32 || p.y < 12 || p.x > innerWidth - 32 || p.y > innerHeight - 88 || !r.n || corner
    if (el.hidden) return
    el.style.left = p.x + 'px'
    el.style.top = p.y + 'px'
    el.textContent = r.name + ' · ' + r.n
    el.style.color = 'rgb(' + r.color.map((k) => Math.floor(70 + k * 185)).join(',') + ')'
  })
  const p = o.predator,
    warning = $('warning')
  warning.hidden = !p.active || p.age > 7.7
  if (!warning.hidden) {
    const a = Math.atan2(s.y - p.y, p.x - s.x)
    warning.style.left = 50 + Math.cos(a) * 32 + '%'
    warning.style.top = 50 + Math.sin(a) * 30 + '%'
    warning.querySelector('span')!.textContent = p.age > 4.1 ? 'Evade!' : 'Predator'
  }
}
function move(e: PointerEvent) {
  if (mode !== 'play' && ocean) return
  mx = e.clientX / innerWidth - 0.5
  my = 0.5 - e.clientY / innerHeight
  hasMoved = true
}
window.addEventListener('pointermove', move)
window.onblur = () => {
  if (mode === 'play') show('pause')
}
view.renderer.domElement.onpointerdown = (e) => {
  move(e)
  if (mode !== 'play') return
  if (e.button === 0) ocean!.boost()
  if (e.button === 2) ocean!.player.guard = true
}
window.onpointerup = (e) => {
  if (ocean && e.button === 2) ocean.player.guard = false
}
window.oncontextmenu = (e) => e.preventDefault()
window.addEventListener('pointerdown', () => audio.start(), { once: true })
window.addEventListener('keydown', () => audio.start(), { once: true })
window.onkeydown = (e) => {
  if (e.repeat || e.target === nameField) return
  const key = e.key.toLowerCase()
  if (key === 'm') {
    mute()
    if (mode === 'settings') show('settings')
    return
  }
  if (key === 'escape') {
    if (mode === 'play') show('pause')
    else if (mode === 'pause') show('play')
    else if (mode === 'help' || mode === 'settings') show(back)
    return
  }
  if (mode === 'over' && key === 'enter' && !(e.target instanceof HTMLButtonElement)) {
    begin()
    return
  }
  if (mode !== 'play') return
  if (key === ' ') {
    e.preventDefault()
    ocean!.split()
  }
  if (key === 'shift') ocean!.boost()
  if (['1', '2', '3', '4'].includes(key)) ocean!.formation(+key - 1)
}
window.onresize = () => {
  view.resize()
  dirty = true
}
document.onvisibilitychange = () => {
  if (document.hidden && mode === 'play') show('pause')
  audio.update()
  last = performance.now()
}
function frame(now: number) {
  const dt = clamp((now - last) / 1000, 0, 0.1)
  last = now
  requestAnimationFrame(frame)
  if (document.hidden) return
  if (mode === 'play' && ocean) {
    const s = ocean.player
    accum += dt
    while (accum >= step && mode === 'play') {
      if (Math.hypot(mx * innerWidth, my * innerHeight) < 18) {
        s.tx = s.x
        s.ty = s.y
      } else {
        s.tx = view.x + mx * view.w
        s.ty = view.y + my * view.h
      }
      ocean.update(step)
      accum -= step
      if (ocean.peak > best) {
        best = ocean.peak
        save()
      }
      if (!s.n) finish()
      else if (ocean.choices.length) show('evolve')
    }
    audio.motion(s.speed)
  }
  if (!ocean || mode === 'play' || mode === 'over' || dirty) {
    view.draw(ocean, mode === 'play' || !ocean || mode === 'over' ? dt : 0, mx, my)
    if (mode === 'play') updateHud(ocean!)
    dirty = false
  }
}
if (import.meta.env.DEV && location.search.includes('test')) {
  Object.assign(window, {
    debugGame: {
      get ocean() {
        return ocean
      },
      view,
      get mode() {
        return mode
      },
      grow(n: number) {
        const o = ocean!
        while (o.player.n < n) o.player.add(true)
        o.nextStage = stage(n) + 1
      },
      finish,
    },
  })
}
requestAnimationFrame(frame)
