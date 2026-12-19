import { MathUtils, Vector3, type Group, type PerspectiveCamera } from 'three'
import { islandContacts } from './collision'

export const CHASE_DISTANCE = 23
export const CHASE_HEIGHT = 5.5
export const CRUISE_SPEED = 55
export const BOOST_SPEED = 110
export const spawn = new Vector3(318, 176, 393)
export const heading = Math.atan2(spawn.x, spawn.z)
export const pitch = -0.26

const KEY_RATE = MathUtils.degToRad(90)
const PIXEL_ANGLE = MathUtils.degToRad(0.12)
const MAX_PITCH = MathUtils.degToRad(75)
const MAX_BANK = MathUtils.degToRad(18)
const LEVEL_TIME = 0.4
const BOUNCE_TIME = 0.25
const CLEARANCE = 0.001

export interface FlightInput {
  thrust: boolean
  brake: boolean
  horizontal: number
  vertical: number
  boost?: boolean
}

export class Flight {
  contacts = islandContacts
  readonly position = new Vector3()
  speed = 0
  yaw = 0
  pitch = 0
  bank = 0
  hull = 100
  hitCooldown = 0

  private readonly direction = new Vector3()
  private readonly delta = new Vector3()
  private mouseYaw = 0
  private levelFrom = 0
  private levelElapsed = LEVEL_TIME
  private chaseFraction = 1
  private bounceElapsed = BOUNCE_TIME
  private yawOffset = 0
  private pitchOffset = 0

  // The velocity changes instantly at a hit. Ease the view along the shorter
  // arc without changing the player's steering or rolling the horizon.
  get viewYaw() {
    return this.yaw + this.yawOffset * (1 - MathUtils.smoothstep(this.bounceElapsed, 0, BOUNCE_TIME))
  }

  get viewPitch() {
    const angle =
      this.pitch + this.pitchOffset * (1 - MathUtils.smoothstep(this.bounceElapsed, 0, BOUNCE_TIME))
    return MathUtils.clamp(angle, -MAX_PITCH, MAX_PITCH)
  }

  reset(position: Vector3, yaw: number, pitch: number) {
    this.position.copy(position)
    this.yaw = yaw
    this.pitch = MathUtils.clamp(pitch, -MAX_PITCH, MAX_PITCH)
    this.speed = this.mouseYaw = this.bank = 0
    this.hull = 100
    this.hitCooldown = 0
    this.bounceElapsed = BOUNCE_TIME
    this.levelElapsed = LEVEL_TIME
    this.chaseFraction = 1
  }

  steer(dx: number, dy: number) {
    if (!this.hull) return
    // Mouse deltas are already displacements. Consume each exactly once.
    this.yaw -= dx * PIXEL_ANGLE
    this.mouseYaw -= dx * PIXEL_ANGLE
    if (dy !== 0) {
      this.levelElapsed = LEVEL_TIME
      this.pitch = MathUtils.clamp(this.pitch - dy * PIXEL_ANGLE, -MAX_PITCH, MAX_PITCH)
    }
  }

  level() {
    this.levelFrom = this.pitch
    this.levelElapsed = 0
  }

  update(dt: number, input: FlightInput) {
    if (dt <= 0 || !this.hull) return
    const turn = MathUtils.clamp(this.mouseYaw / (KEY_RATE * dt) - input.horizontal, -1, 1)
    this.mouseYaw = 0
    this.bank = MathUtils.damp(this.bank, turn * MAX_BANK, 12, dt)
    if (turn === 0 && Math.abs(this.bank) < 0.001) this.bank = 0
    this.chaseFraction = Math.min(1, this.chaseFraction + dt * 3)

    // Keep the impact speed and remaining travel accurate on long frames.
    const steps = Math.ceil(dt * 120)
    for (let i = 0; i < steps && this.hull; i++) this.advance(dt / steps, input)
  }

  private advance(dt: number, input: FlightInput) {
    this.hitCooldown = Math.max(0, this.hitCooldown - dt)
    this.bounceElapsed = Math.min(BOUNCE_TIME, this.bounceElapsed + dt)
    const yawStep = -input.horizontal * KEY_RATE * dt
    const oldPitch = this.pitch
    if (input.vertical) {
      this.levelElapsed = LEVEL_TIME
      this.pitch = MathUtils.clamp(this.pitch + input.vertical * KEY_RATE * dt, -MAX_PITCH, MAX_PITCH)
    } else if (this.levelElapsed < LEVEL_TIME) {
      this.levelElapsed = Math.min(LEVEL_TIME, this.levelElapsed + dt)
      this.pitch = this.levelFrom * (1 - MathUtils.smoothstep(this.levelElapsed, 0, LEVEL_TIME))
    }
    const yaw = this.yaw + yawStep / 2
    const pitch = (oldPitch + this.pitch) / 2
    this.yaw += yawStep

    const limit = input.boost ? BOOST_SPEED : CRUISE_SPEED
    const target = input.thrust && !input.brake ? limit : 0
    const rate = input.brake ? 2 * BOOST_SPEED : limit
    const oldSpeed = this.speed
    const ramp = Math.min(dt, Math.abs(target - oldSpeed) / rate)
    this.speed =
      Math.abs(target - oldSpeed) <= rate * dt + 1e-9
        ? target
        : oldSpeed + Math.sign(target - oldSpeed) * rate * dt
    // Integrate the acceleration ramp and any time left at constant speed.
    const distance = ((oldSpeed + this.speed) * ramp) / 2 + this.speed * (dt - ramp)
    if (!distance) return
    const flat = Math.cos(pitch)
    this.direction.set(-Math.sin(yaw) * flat, Math.sin(pitch), -Math.cos(yaw) * flat)
    this.delta.copy(this.direction).multiplyScalar(distance)

    const hit = this.contacts.flightContact(this.position, this.delta, 'player')
    if (!hit) {
      this.position.add(this.delta)
      return
    }
    this.position.addScaledVector(this.delta, hit.fraction)
    this.position.addScaledVector(hit.normal, CLEARANCE)
    const incidence = Math.abs(this.direction.dot(hit.normal))
    if (this.hitCooldown <= 1e-9) {
      const damage = MathUtils.clamp(Math.round((25 * this.speed * incidence) / CRUISE_SPEED), 5, 40)
      this.hull = Math.max(0, this.hull - damage)
      this.hitCooldown = 1
    }
    if (!this.hull) {
      this.speed = 0
      return
    }
    this.speed *= 1 - 0.45 * incidence
    this.ricochet(hit.normal, incidence)
  }

  private ricochet(normal: Vector3, incidence: number) {
    const fromYaw = this.viewYaw
    const fromPitch = this.viewPitch
    // Retain travel along the wall. Give shallow grazes enough outward motion
    // to separate, even with thrust held through the impact.
    this.direction.addScaledVector(normal, incidence + Math.max(0.2, incidence))
    this.direction.normalize()
    const reflectedYaw = Math.atan2(-this.direction.x, -this.direction.z)
    const reflectedPitch = MathUtils.clamp(Math.asin(this.direction.y), -MAX_PITCH, MAX_PITCH)

    // Look one second of boosted flight ahead. A shorter probe can miss the
    // opposite beam in a tower and trap the ship in repeated bounces.
    let best = -1
    for (const turn of [0, 65, -65, 110, -110]) {
      const yaw = reflectedYaw + MathUtils.degToRad(turn)
      for (const pitch of [reflectedPitch, 0.95, 0, -0.95]) {
        const flat = Math.cos(pitch)
        this.delta.set(-Math.sin(yaw) * flat, Math.sin(pitch), -Math.cos(yaw) * flat)
        if (this.delta.dot(normal) < 0.01) continue
        const obstacle = this.contacts.flightContact(
          this.position,
          this.delta.multiplyScalar(BOOST_SPEED),
          'player',
        )
        const clearance = obstacle?.fraction ?? 1
        if (clearance > best) {
          best = clearance
          this.yaw = yaw
          this.pitch = MathUtils.clamp(pitch, -MAX_PITCH, MAX_PITCH)
        }
        if (!obstacle) break
      }
      if (best === 1) break
    }
    const difference = fromYaw - this.yaw
    this.yawOffset = Math.atan2(Math.sin(difference), Math.cos(difference))
    this.pitchOffset = fromPitch - this.pitch
    this.levelElapsed = LEVEL_TIME
    this.bounceElapsed = 0
  }

  pose(ship: Group, camera: PerspectiveCamera, cockpit: boolean) {
    ship.position.copy(this.position)
    ship.rotation.set(this.viewPitch, this.viewYaw, this.bank, 'YXZ')
    camera.rotation.set(this.viewPitch, this.viewYaw, 0, 'YXZ')
    camera.position.copy(this.position)
    ship.visible = !cockpit
    if (cockpit) return

    // Keep the same sight line in both views. Retract immediately before a
    // wall, then extend gradually once there is space behind the player.
    this.delta.set(0, CHASE_HEIGHT, CHASE_DISTANCE).applyQuaternion(camera.quaternion)
    const hit = this.contacts.flightContact(this.position, this.delta, 'camera')
    if (hit) this.chaseFraction = Math.min(this.chaseFraction, hit.fraction)
    camera.position.addScaledVector(this.delta, this.chaseFraction)
    ship.visible = this.chaseFraction * CHASE_DISTANCE > 8
  }
}
