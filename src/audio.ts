import { fuelRate } from './mission'
import { jump as jumpAt } from './sequence'

type Sound =
  | 'engine'
  | 'pulse'
  | 'roar'
  | 'ricochet'
  | 'crash'
  | 'music'
  | 'startup'
  | 'navigation'
  | 'jump'
  | 'victory'
  | 'defeat'

// Legacy SoundDX9 segments 1, 3 and 4, anchored to the cutscene clock.
const introCues = [
  { at: 0, name: 'startup', volume: 0.36 },
  { at: 40 / fuelRate, name: 'navigation', volume: 0.18 },
  { at: jumpAt, name: 'jump', volume: 0.32 },
] as const

export class FlightAudio {
  private context?: AudioContext
  private gain?: GainNode
  private engine?: AudioBufferSourceNode
  private samples = new Map<Sound, Promise<AudioBuffer | null>>()
  private playing = new Map<string, AudioScheduledSourceNode>()
  private pending = new Set<Sound>()
  private session = 0
  private introTime = -1
  enabled = false

  constructor(private readonly sounds: Record<Sound, string>) {}

  // A context created before user input may start suspended. Queue the
  // title music now so the first permitted gesture can unlock it.
  init(context: AudioContext) {
    this.context = context
    this.gain = context.createGain()
    this.gain.gain.value = 0
    this.gain.connect(context.destination)
    const engine = (this.engine = context.createBufferSource())
    engine.loop = true
    engine.connect(this.gain)
    void this.sample('engine').then((buffer) => {
      if (!buffer) return
      engine.buffer = buffer
      engine.start()
    })
    for (const name of ['pulse', 'roar', 'ricochet', 'crash'] as const) void this.sample(name)
    for (const cue of introCues) void this.sample(cue.name)
    this.enabled = true
  }

  resume() {
    if (this.enabled && this.context && this.context.state !== 'running') {
      void this.context.resume().catch(() => {
        /* Retry on the next user gesture. */
      })
    }
  }

  get dragonPlaying() {
    // Include the first frame while play() awaits decoding. track() removes
    // the current source on ended, even if a newer roar replaced the last one.
    return (
      this.enabled &&
      this.context?.state === 'running' &&
      (this.pending.has('roar') || this.playing.has('roar'))
    )
  }

  private sample(name: Sound) {
    let loading = this.samples.get(name)
    if (!loading) {
      loading = fetch(this.sounds[name])
        .then((response) => response.arrayBuffer())
        .then((data) => this.context!.decodeAudioData(data))
        .catch(() => null)
      // The long ending tracks only need to live as long as their playback.
      if (name !== 'victory' && name !== 'defeat') this.samples.set(name, loading)
    }
    return loading
  }

  clear() {
    // An in-progress decode must never start a voice after a skip or mute.
    this.session++
    this.pending.clear()
    this.introTime = -1
    for (const source of this.playing.values()) source.stop()
    this.playing.clear()
    if (this.gain && this.context) {
      this.gain.gain.cancelScheduledValues(this.context.currentTime)
      this.gain.gain.setValueAtTime(0, this.context.currentTime)
    }
  }

  private track(name: string, source: AudioScheduledSourceNode) {
    this.playing.get(name)?.stop()
    this.playing.set(name, source)
    source.onended = () => {
      if (this.playing.get(name) === source) this.playing.delete(name)
    }
  }

  private async play(name: Sound, volume: number, fallback?: [number, number, number], at?: number) {
    if (!this.enabled || this.pending.has(name)) return
    this.pending.add(name)
    const session = this.session
    const sample = await this.sample(name)
    if (session !== this.session) return
    this.pending.delete(name)
    if (!sample) {
      if (fallback) this.tone(...fallback, volume, name)
      return
    }
    // Resume in sync after a pause or late unmute, skipping expired cues.
    const offset = at === undefined ? 0 : this.introTime - at
    if (offset < 0 || offset >= sample.duration) return
    const ctx = this.context!
    const source = ctx.createBufferSource()
    source.buffer = sample
    source.loop = name === 'music'
    const output = ctx.createGain()
    output.gain.value = volume
    source.connect(output).connect(ctx.destination)
    this.track(name, source)
    source.start(0, offset)
  }

  title() {
    if (!this.playing.has('music')) void this.play('music', 0.15)
  }

  intro(seconds: number) {
    if (!this.enabled) return
    if (seconds < this.introTime) this.clear()
    const previous = this.introTime
    this.introTime = seconds
    if (previous < 0 && !this.playing.has('music')) void this.play('music', 0.15, undefined, 0)
    for (const { at, name, volume } of introCues) {
      if (previous < at && seconds >= at) void this.play(name, volume, undefined, at)
    }
  }

  toggle() {
    if (!this.context) return
    this.enabled = !this.enabled
    if (this.enabled) {
      this.resume()
      this.tone(380, 590, 0.14, 0.06)
    } else {
      this.clear()
      void this.context.suspend()
    }
  }

  update(flying: boolean, speed: number) {
    if (!this.enabled) return
    const t = this.context!.currentTime
    this.gain!.gain.setTargetAtTime(flying ? 0.026 + speed * 0.00053 : 0, t, 0.13)
    this.engine!.playbackRate.setTargetAtTime(0.65 + speed * 0.0048, t, 0.13)
  }
  private tone(from: number, to: number, length: number, volume: number, name = 'tone') {
    if (!this.enabled) return
    const ctx = this.context!
    const osc = ctx.createOscillator()
    const output = ctx.createGain()
    osc.connect(output).connect(ctx.destination)
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(from, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + length)
    output.gain.setValueAtTime(volume, ctx.currentTime)
    output.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length)
    this.track(name, osc)
    osc.start()
    osc.stop(ctx.currentTime + length)
  }
  impact() {
    void this.play('crash', 0.23, [162, 22, 0.54])
  }
  fire() {
    void this.play('pulse', 0.22, [930, 100, 0.22])
  }
  fireball() {
    this.tone(210, 39, 0.6, 0.1, 'fireball')
  }
  wall() {
    void this.play('ricochet', 0.12, [420, 85, 0.13])
  }
  dragon() {
    void this.play('roar', 0.35, [240, 38, 0.65])
  }
  lowFuel() {
    this.tone(680, 440, 0.45, 0.08)
  }
  finish(won: boolean) {
    this.clear()
    if (won) void this.play('victory', 0.23, [390, 880, 0.85])
    else void this.play('defeat', 0.44, [180, 40, 0.85])
  }
}
