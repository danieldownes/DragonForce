import * as T from 'three'
import type { World } from './world'

// Practice rounds stop at scenery. Dragon routes stay active throughout a flight.
export function createEffects(world: World) {
  const { scene, island, ship, camera } = world
  const ray = new T.Raycaster()
  const impactPoint = new T.Vector3()
  const direction = new T.Vector3()
  ray.far = 750
  const geometry = new T.CylinderGeometry(0.047, 0.086, 5, 6).rotateX(Math.PI / 2)
  const material = new T.MeshBasicMaterial({ color: 0xb9feff, toneMapped: false })
  const bolts = Array.from({ length: 24 }, () => {
    const mesh = new T.Mesh(geometry, material)
    mesh.visible = false
    scene.add(mesh)
    return { mesh, distance: 0, direction: new T.Vector3() }
  })
  let index = 0
  let delay = 0
  function update(dt: number, flying: boolean, firing: boolean) {
    delay = Math.max(0, delay - dt)
    if (!flying) return 0
    // Use the same ray for the projected chase sight and the shot. Start at
    // the ship so a nearby wall cannot be skipped by the muzzle offset.
    camera.getWorldDirection(direction)
    ray.set(ship.position, direction)
    const distance = ray.intersectObject(island)[0]?.distance ?? ray.far
    ray.ray.at(distance, impactPoint)
    if (firing && !delay) {
      delay = 0.17
      const bolt = bolts[index++ % bolts.length]
      bolt.mesh.visible = true
      bolt.direction.copy(direction)
      bolt.mesh.position.copy(ship.position).addScaledVector(direction, 5)
      bolt.mesh.quaternion.copy(camera.quaternion)
      bolt.distance = distance - 5
      audio.fire()
    }
    for (const bolt of bolts) {
      if (!bolt.mesh.visible) continue
      bolt.mesh.position.addScaledVector(bolt.direction, dt * 500)
      bolt.distance -= dt * 500
      bolt.mesh.visible = bolt.distance > 0
    }
    return delay > 0.09 ? 1 : 0
  }
  function clear() {
    for (const bolt of bolts) bolt.mesh.visible = false
    delay = 0
  }
  return { update, clear, impactPoint }
}

class FlightAudio {
  private context?: AudioContext
  private gain?: GainNode
  private engine?: OscillatorNode
  enabled = false

  toggle() {
    if (!this.context) {
      this.context = new AudioContext()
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
    } else void this.context.suspend()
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
    this.tone(162, 22, 0.54, 0.29)
  }
  fire() {
    this.tone(930, 100, 0.22, 0.065)
  }
}
export const audio = new FlightAudio()
