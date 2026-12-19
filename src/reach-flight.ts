import { MathUtils, Vector3, type Group, type PerspectiveCamera } from 'three'
import { Flight, CHASE_HEIGHT, CHASE_DISTANCE, type FlightInput } from './flight'
import { halfLength } from './reach-paths'

const east = -Math.PI / 2
const cruise = 86
const panSpeed = 150
const centreHeight = 128
const width = 305
const { clamp, damp, lerp, smoothstep } = MathUtils

// The mouse moves a point on a plane across the valley. Input changes the
// destination, never the course, so a long drag can't turn the ship around.
export class ReachFlight extends Flight {
  private goal = new Vector3()
  private step = new Vector3()
  private probe = new Vector3()
  private ahead = new Vector3(100, 0, 0)
  private avoiding = false
  private side = 0
  private lift = 0
  private chase = 1

  override reset(position: Vector3, yaw: number, pitch: number) {
    super.reset(position, yaw, pitch)
    this.speed = cruise
    this.goal.copy(position)
    this.side = this.lift = 0
    this.chase = 1
    this.avoiding = false
  }

  override steer(dx: number, dy: number) {
    if (!this.hull || this.avoiding) return
    this.pan(dx * 0.4, -dy * 0.4)
  }

  private pan(right: number, up: number) {
    this.goal.z = clamp(this.goal.z + right, -width, width)
    this.goal.y = clamp(this.goal.y + up, 12, 350)
  }

  override level() {
    if (!this.avoiding) this.goal.set(0, centreHeight, 0)
  }

  // Find the nearest open lane along the face that was hit. Approach it
  // sideways before restarting forward motion, without spinning the view.
  private deflect() {
    const p = this.position
    const sign = p.z > 0 ? -1 : 1
    for (let d = 20; d <= 360; d += 20) {
      for (const [right, up] of [
        [0, d],
        [sign * d, 0],
        [-sign * d, 0],
        [0, -d],
      ]) {
        const y = p.y + up,
          z = p.z + right
        if (y < 12 || y > 350 || Math.abs(z) > width) continue
        this.step.set(0, up, right)
        if (this.contacts.flightContact(p, this.step, 'player')) continue
        this.probe.set(p.x, y, z)
        if (this.contacts.flightContact(this.probe, this.ahead, 'player')) continue
        this.goal.copy(this.probe)
        this.avoiding = true
        return
      }
    }
    this.level()
  }

  override update(dt: number, input: FlightInput) {
    while (dt > 1e-9 && this.hull) {
      const h = Math.min(dt, 1 / 60)
      this.advanceLane(h, input)
      dt -= h
    }
  }

  private advanceLane(dt: number, input: FlightInput) {
    this.hitCooldown = Math.max(0, this.hitCooldown - dt)
    this.chase = Math.min(1, this.chase + dt * 3)
    const p = this.position
    if (!this.avoiding) this.pan(input.horizontal * panSpeed * dt, input.vertical * panSpeed * dt)
    const approach = smoothstep(p.x, halfLength - 460, halfLength - 180)
    const target = input.brake ? 44 : input.thrust ? (input.boost ? 135 : 110) : cruise
    // Give the player time to dodge as they catch up with the boss.
    this.speed = damp(this.speed, lerp(target, 14, approach), 5, dt)
    const limit = panSpeed * dt
    const blend = 1 - Math.exp(-13 * dt)
    const lateral = clamp((this.goal.z - p.z) * blend, -limit, limit)
    const vertical = clamp((this.goal.y - p.y) * blend, -limit, limit)
    this.step.set(this.avoiding ? 0 : this.speed * dt, vertical, lateral)
    const hit = this.contacts.flightContact(p, this.step, 'player')
    if (hit) {
      p.addScaledVector(this.step, Math.max(0, hit.fraction - 0.002))
      if (!this.hitCooldown) {
        this.hull = Math.max(0, this.hull - Math.round(9 + this.speed * 0.12))
        this.hitCooldown = 1
      }
      this.speed *= 0.55
      this.avoiding = false
      this.deflect()
    } else {
      p.add(this.step)
      if (this.avoiding && Math.hypot(this.goal.y - p.y, this.goal.z - p.z) < 0.5) this.avoiding = false
    }
    this.side = damp(this.side, lateral / limit, 10, dt)
    this.lift = damp(this.lift, vertical / limit, 10, dt)
    this.bank = -0.36 * this.side
    this.yaw = east - 0.068 * this.side
    this.pitch = damp(this.pitch, -0.077 + 0.06 * this.lift, 7, dt)
  }

  override pose(ship: Group, camera: PerspectiveCamera, cockpit: boolean) {
    ship.position.copy(this.position)
    ship.rotation.set(this.pitch + 0.16 * this.lift, this.yaw - 0.15 * this.side, this.bank, 'YXZ')
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    camera.position.copy(this.position)
    ship.visible = !cockpit
    if (cockpit) return
    this.step
      .set(-this.side * 4, CHASE_HEIGHT - this.lift * 2.6, CHASE_DISTANCE)
      .applyQuaternion(camera.quaternion)
    const hit = this.contacts.flightContact(this.position, this.step, 'camera')
    if (hit) this.chase = Math.min(this.chase, hit.fraction)
    camera.position.addScaledVector(this.step, this.chase)
    ship.visible = this.chase * CHASE_DISTANCE > 8
  }

  // The gun can lead targets ahead without pulling the pilot off course.
  inArc(target: Vector3) {
    const dx = target.x - this.position.x
    return (
      dx > 5 &&
      dx < 1450 &&
      Math.abs(target.z - this.position.z) < dx * 0.77 &&
      Math.abs(target.y - this.position.y) < dx * 0.45
    )
  }

  gunDirection(out: Vector3) {
    return out
      .set(
        1,
        (this.position.y - centreHeight) / 580 + 0.11 * this.lift,
        this.position.z / 600 + 0.15 * this.side,
      )
      .normalize()
  }
}
