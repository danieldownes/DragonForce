import * as T from 'three'
import { glowTexture, type World } from './world'
import { fuelRate, type Mission } from './mission'
import { jump as jumpAt } from './sequence'
import pulse from '../assets/original/sounds/pulse.wav?url'
import roar from '../assets/original/sounds/dragon_hit_die1.wav?url'
import ricochet from '../assets/original/sounds/bullet_hit.wav?url'
import crash from '../assets/original/sounds/collide.wav?url'
import music from '../assets/original/sounds/starsng.wav?url'
import startup from '../assets/converted/sounds/engine_startup.wav?url'
import navigation from '../assets/original/sounds/R2_2.wav?url'
import jump from '../assets/converted/sounds/e1.wav?url'
import victory from '../assets/converted/sounds/win_game.wav?url'
import defeat from '../assets/original/sounds/lost_game.wav?url'

export function createEffects({ scene, bolt, camera }: World) {
  const forward = new T.Vector3(0, 0, -1)
  // The original cannon mesh is two crossed planes. Give its tail a visible
  // core when looking straight down the barrel in the cockpit.
  const core = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), new T.MeshBasicMaterial({ color: 0xcfffff }))
  core.position.z = -1.2
  bolt.add(core)

  const vertices: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 90; i++) {
    const v = new T.Vector3().randomDirection().multiplyScalar(0.2 + Math.random() * 0.8)
    vertices.push(v.x, v.y, v.z)
    colors.push(1, 0.25 + Math.random() * 0.65, 0.07)
  }
  const spray = new T.BufferGeometry()
  spray.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  spray.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const sparkTexture = glowTexture(true)
  const sparks = Array.from({ length: 8 }, () => {
    const material = new T.PointsMaterial({
      map: sparkTexture,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })
    const cloud = new T.Points(spray, material)
    cloud.visible = false
    scene.add(cloud)
    return { cloud, material, age: 0, big: false }
  })
  let index = 0
  function burst(position: T.Vector3, big: boolean) {
    const spark = sparks[index++ % sparks.length]
    spark.big = big
    spark.age = 0
    spark.cloud.position.copy(position)
    spark.cloud.rotation.y = Math.random() * Math.PI * 2
    spark.cloud.visible = true
  }

  function update(dt: number, mission: Mission) {
    const round = mission.bolt
    bolt.visible =
      mission.inFlight && !mission.result && round.position.distanceToSquared(camera.position) > 25
    if (bolt.visible) {
      bolt.position.copy(round.position)
      bolt.quaternion.setFromUnitVectors(forward, round.direction)
    }
    for (const spark of sparks) {
      if (!spark.cloud.visible) continue
      spark.age += dt
      const u = spark.age / (spark.big ? 0.65 : 0.28)
      spark.cloud.visible = u < 1
      spark.material.size = (spark.big ? 2.2 : 1.1) * Math.max(0, 1 - u)
      spark.cloud.scale.setScalar((1 - (1 - u) ** 3) * (spark.big ? 18 : 6))
      spark.cloud.position.y -= 14 * spark.age * dt
      spark.material.opacity = Math.max(0, 1 - u)
    }
  }
  function clear() {
    for (const spark of sparks) spark.cloud.visible = false
    bolt.visible = false
    audio.clear()
  }
  return { burst, update, clear }
}

const sounds = { pulse, roar, ricochet, crash, music, startup, navigation, jump, victory, defeat }
type Sound = keyof typeof sounds

// Legacy SoundDX9 segments 1, 3 and 4, anchored to the cutscene clock.
const introCues = [
  { at: 0, name: 'startup', volume: 0.36 },
  { at: 40 / fuelRate, name: 'navigation', volume: 0.18 },
  { at: jumpAt, name: 'jump', volume: 0.32 },
] as const

class FlightAudio {
  private context?: AudioContext
  private gain?: GainNode
  private engine?: OscillatorNode
  private samples = new Map<Sound, Promise<AudioBuffer | null>>()
  private playing = new Map<string, AudioScheduledSourceNode>()
  private pending = new Set<Sound>()
  private session = 0
  private introTime = -1
  enabled = false

  private sample(name: Sound) {
    let loading = this.samples.get(name)
    if (!loading) {
      loading = fetch(sounds[name])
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
      if (fallback) this.tone(...fallback, volume)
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
    if (!this.context) {
      this.context = new AudioContext()
      for (const name of ['pulse', 'roar', 'ricochet', 'crash'] as const) void this.sample(name)
      for (const cue of introCues) void this.sample(cue.name)
      this.gain = this.context.createGain()
      this.gain.gain.value = 0
      this.gain.connect(this.context.destination)
      this.engine = this.context.createOscillator()
      this.engine.type = 'triangle'
      this.engine.connect(this.gain)
      this.engine.start()
    }
    this.enabled = !this.enabled
    if (this.enabled) {
      void this.context.resume()
      this.tone(380, 590, 0.14, 0.06)
    } else {
      this.clear()
      void this.context.suspend()
    }
  }

  update(flying: boolean, speed: number) {
    if (!this.enabled) return
    const t = this.context!.currentTime
    this.gain!.gain.setTargetAtTime(flying ? 0.024 + speed * 0.00055 : 0, t, 0.07)
    this.engine!.frequency.setTargetAtTime(48 + speed * 0.72, t, 0.08)
  }
  private tone(from: number, to: number, length: number, volume: number) {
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
    this.track('tone', osc)
    osc.start()
    osc.stop(ctx.currentTime + length)
  }
  impact() {
    void this.play('crash', 0.23, [162, 22, 0.54])
  }
  fire() {
    void this.play('pulse', 0.22, [930, 100, 0.22])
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
export const audio = new FlightAudio()
