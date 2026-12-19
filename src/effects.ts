import * as T from 'three'
import { glowTexture, type World } from './world'
import type { Mission } from './mission'
import pulse from '../assets/original/sounds/pulse.wav?url'
import roar from '../assets/original/sounds/dragon_hit_die1.wav?url'
import ricochet from '../assets/original/sounds/bullet_hit.wav?url'
import crash from '../assets/original/sounds/collide.wav?url'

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

class FlightAudio {
  private context?: AudioContext
  private gain?: GainNode
  private engine?: OscillatorNode
  private samples = new Map<string, AudioBuffer>()
  private playing = new Map<string, AudioBufferSourceNode>()
  enabled = false

  private async load(context: AudioContext) {
    for (const [name, url] of Object.entries({ pulse, roar, ricochet, crash })) {
      try {
        const response = await fetch(url)
        this.samples.set(name, await context.decodeAudioData(await response.arrayBuffer()))
      } catch {
        // Fall back to short generated cues if a WAV cannot be decoded.
      }
    }
  }

  clear() {
    for (const source of this.playing.values()) source.stop()
    this.playing.clear()
  }

  private play(name: string, volume: number, from: number, to: number, length: number) {
    if (!this.enabled) return
    const sample = this.samples.get(name)
    if (!sample) return this.tone(from, to, length, volume)
    const ctx = this.context!
    const source = ctx.createBufferSource()
    source.buffer = sample
    const output = ctx.createGain()
    output.gain.value = volume
    source.connect(output).connect(ctx.destination)
    // Keep rapid shots into a nearby wall from stacking many copies of the same sound.
    this.playing.get(name)?.stop()
    this.playing.set(name, source)
    source.onended = () => {
      if (this.playing.get(name) === source) this.playing.delete(name)
    }
    source.start()
  }

  toggle() {
    if (!this.context) {
      this.context = new AudioContext()
      void this.load(this.context)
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
    osc.start()
    osc.stop(ctx.currentTime + length)
  }
  impact() {
    this.play('crash', 0.23, 162, 22, 0.54)
  }
  fire() {
    this.play('pulse', 0.22, 930, 100, 0.22)
  }
  wall() {
    this.play('ricochet', 0.12, 420, 85, 0.13)
  }
  dragon() {
    this.play('roar', 0.35, 240, 38, 0.65)
  }
  lowFuel() {
    this.tone(680, 440, 0.45, 0.08)
  }
  finish(won: boolean) {
    this.tone(won ? 390 : 180, won ? 880 : 40, 0.85, 0.12)
  }
}
export const audio = new FlightAudio()
