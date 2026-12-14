export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private current?: GainNode

  private waterNoise?: AudioBuffer
  private last = 0
  private distant = 0
  volume = 0.48
  muted = false
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.master = c.createGain()
    this.master.connect(c.destination)
    this.master.gain.value = 0
    this.update()
    const buffer = (this.waterNoise = c.createBuffer(1, c.sampleRate * 5, c.sampleRate))
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = c.createBufferSource(),
      filter = c.createBiquadFilter()
    noise.buffer = buffer
    noise.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 295
    this.current = c.createGain()
    this.current.gain.value = 0.18
    noise.connect(filter).connect(this.current).connect(this.master)
    noise.start()
    for (const f of [55, 82.51, 110.12]) {
      const osc = c.createOscillator(),
        gain = c.createGain()
      osc.frequency.value = f
      gain.gain.value = 0.022
      osc.connect(gain).connect(this.master)
      osc.start()
    }
  }
  update() {
    if (this.ctx)
      this.master!.gain.setTargetAtTime(
        this.muted || document.hidden ? 0 : this.volume,
        this.ctx.currentTime,
        0.065,
      )
  }
  motion(speed: number) {
    const c = this.ctx
    if (!c || this.muted) return
    this.current!.gain.setTargetAtTime(0.17 + speed * 0.001, c.currentTime, 0.24)
    if (c.currentTime > this.distant) {
      this.distant = c.currentTime + 10 + Math.random() * 11
      this.tone(165, 5, 0.029, 0, 146)
      this.tone(220, 4, 0.02, 1.3, 247)
    }
  }
  private tone(hz: number, duration: number, level: number, delay = 0, end = hz) {
    const c = this.ctx!,
      t = c.currentTime + delay
    const osc = c.createOscillator(),
      gain = c.createGain()
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(level, t + Math.min(duration * 0.14, 0.38))
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(this.master!)
    osc.start(t)
    osc.stop(t + duration + 0.01)
  }
  play(event: string) {
    const c = this.ctx
    if (!c || this.muted) return
    if (event === 'food') {
      if (c.currentTime - this.last < 0.105) return
      this.last = c.currentTime
      const f = [330, 440, 494, 554, 659, 740][Math.floor(Math.random() * 6)]
      this.tone(f, 0.7, 0.085)
      this.tone(f * 2, 0.24, 0.023)
    } else if (event === 'warning') {
      for (let i = 0; i < 4; i++) {
        this.tone(76, 2.1, 0.2, i * 1.25, 36)
        this.tone(93, 1.7, 0.095, i * 1.25, 48)
      }
    } else if (event === 'boost') {
      this.tone(128, 1, 0.145, 0, 460)
      const n = c.createBufferSource(),
        g = c.createGain(),
        f = c.createBiquadFilter(),
        t = c.currentTime
      n.buffer = this.waterNoise!
      f.type = 'bandpass'
      f.frequency.setValueAtTime(175, t)
      f.frequency.exponentialRampToValueAtTime(1450, t + 0.65)
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(0.57, t + 0.15)
      g.gain.exponentialRampToValueAtTime(0.001, t + 1)
      n.connect(f).connect(g).connect(this.master!)
      n.start()
      n.stop(t + 1)
    } else if (event === 'hit') this.tone(125, 0.4, 0.18, 0, 48)
    else if (event === 'strike') this.tone(420, 0.32, 0.11, 0, 880)
    else {
      const tones =
        event === 'over'
          ? [440, 330, 294, 220, 165, 110]
          : event === 'evolve'
            ? [330, 494, 659, 880, 988]
            : event === 'split'
              ? [440, 220]
              : [220, 330, 494]
      tones.forEach((f, i) =>
        this.tone(f, event === 'over' ? 3 : 1.28, 0.092, i * (event === 'over' ? 0.21 : 0.082)),
      )
    }
  }
}
