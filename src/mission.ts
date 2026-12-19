import { MathUtils, Vector3 } from 'three'
import { dragonContact } from './collision'
import { ReachFlight } from './reach-flight'
import { sphereContact, type ReachBoss } from './reach-boss'
import type { createDragons } from './dragons'
import type { Flight, FlightInput } from './flight'

// The old game added 0.05 to its clock each update. The hyperspace sequence
// had already spent 75 of the 500 units when it unlocked the controls.
const hz = 60
const ticksPerUnit = 20
export const startFuel = 500 - 75
export const fuelRate = hz / ticksPerUnit
const shotTicks = 40
const range = (shotTicks * (shotTicks + 1) * (2 * shotTicks + 1)) / 60

type Flock = { boss?: ReachBoss } & Pick<
  ReturnType<typeof createDragons>,
  'dragons' | 'remaining' | 'isAlive' | 'down' | 'velocity' | 'update' | 'reset'
>
export type Result = 'won' | 'empty' | 'wreck'
export type MissionEvent =
  | { kind: 'bossHit'; position: Vector3 }
  | { kind: 'bossArrival' | 'fireball' }
  | { kind: 'shot' | 'ram'; index: number; position: Vector3 }
  | { kind: 'wall'; position: Vector3 }
  | { kind: 'impact'; damage: number }
  | { kind: 'fire' | 'lowFuel' }

export function timeLeft(fuel: number) {
  const seconds = Math.ceil(fuel / fuelRate)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

// Invert the legacy sum of squared steps for a velocity-based lead estimate.
// Actual rounds keep their launch direction, even through turns.
function travelTime(distance: number) {
  return Math.min(shotTicks, Math.cbrt(30 * distance) - 0.5) / hz
}

export class Mission {
  readonly events: MissionEvent[] = []
  readonly bolt = { position: new Vector3(), direction: new Vector3(), age: 0 }
  tracking = -1
  result: Result | null = null
  shots = 0
  rams = 0
  private ticks = 0
  private pendingTicks = 0
  private trigger = false
  private hitBoss = false
  private readonly oldShip = new Vector3()
  private readonly oldDragons: Vector3[]
  private readonly delta = new Vector3()
  private readonly end = new Vector3()
  private readonly aim = new Vector3()

  constructor(
    readonly ship: Flight,
    private readonly flock: Flock,
  ) {
    this.oldDragons = flock.dragons.map(() => new Vector3())
  }

  get fuel() {
    return (startFuel * ticksPerUnit - this.ticks) / ticksPerUnit
  }

  get inFlight() {
    return this.bolt.age > 0 && this.bolt.age < shotTicks
  }

  get reloadProgress() {
    return this.bolt.age / shotTicks
  }

  reset(spawn: Vector3, yaw: number, pitch: number) {
    this.ship.reset(spawn, yaw, pitch)
    this.flock.reset()
    this.ticks = this.pendingTicks = this.shots = this.rams = this.bolt.age = 0
    this.tracking = -1
    this.result = null
    this.hitBoss = false
    this.trigger = false
    this.events.length = 0
  }

  trackNext() {
    const boss = this.flock.boss
    if (boss?.active) return (this.tracking = boss.index)
    const count = this.flock.dragons.length
    for (let step = 1; step <= count; step++) {
      const i = (this.tracking + step) % count
      if (this.ship instanceof ReachFlight && !this.ship.inArc(this.flock.dragons[i].position)) continue
      if (this.flock.isAlive(i)) return (this.tracking = i)
    }
    return (this.tracking = -1)
  }

  // Latch short clicks between simulation steps, but don't queue up extra
  // rounds while the cannon is occupied.
  pullTrigger() {
    if (!this.bolt.age) this.trigger = true
  }

  releaseTrigger() {
    this.trigger = false
  }

  update(dt: number, input: FlightInput, fire: boolean) {
    this.events.length = 0
    if (this.result) return
    this.pendingTicks += dt * hz
    while (this.pendingTicks >= 1 - 1e-9 && !this.result) {
      this.pendingTicks--
      this.step(input, fire || this.trigger)
      this.trigger = false
    }
  }

  private step(input: FlightInput, fire: boolean) {
    const { flock, ship, bolt } = this
    this.oldShip.copy(ship.position)
    flock.dragons.forEach((d, i) => this.oldDragons[i].copy(d.position))
    if (ship instanceof ReachFlight) {
      if (
        this.tracking !== -1 &&
        this.tracking !== flock.boss?.index &&
        !ship.inArc(flock.dragons[this.tracking].position)
      )
        this.tracking = -1
    } else {
      if (input.horizontal || input.vertical) this.tracking = -1
      if (this.tracking !== -1) this.track(input.thrust && !fire)
    }
    const hull = ship.hull
    ship.update(1 / hz, input)
    flock.update(1 / hz)
    if (flock.boss) {
      const active = flock.boss.active
      if (flock.boss.update(1 / hz, ship, this.oldShip)) this.events.push({ kind: 'fireball' })
      if (!active && flock.boss.active) {
        this.tracking = -1
        this.events.push({ kind: 'bossArrival' })
      }
    }
    if (ship.hull < hull) {
      if (!flock.boss?.active) this.tracking = -1
      this.events.push({ kind: 'impact', damage: hull - ship.hull })
    }
    this.checkDragons('player', this.oldShip, ship.position, 1)
    if (bolt.age >= shotTicks) {
      bolt.age = 0
    } else if (bolt.age || fire) {
      if (!bolt.age) {
        this.hitBoss = false
        this.events.push({ kind: 'fire' })
        bolt.position.copy(this.oldShip)
        this.forward(bolt.direction)
      }
      bolt.age++
      this.delta.copy(bolt.direction).multiplyScalar(0.1 * bolt.age ** 2)
      this.end.addVectors(bolt.position, this.delta)
      const wall = this.ship.contacts.cityContact(bolt.position, this.delta, 'missile')
      this.checkDragons('missile', bolt.position, this.end, wall ?? 1)
      bolt.position.addScaledVector(this.delta, wall ?? 1)
      if (wall !== null) {
        this.events.push({ kind: 'wall', position: bolt.position.clone() })
        bolt.age = shotTicks
      }
    }

    this.ticks++
    if (this.fuel === 30 * fuelRate) this.events.push({ kind: 'lowFuel' })
    // Both loss checks came after the win check in RenderAlienCity.
    if (!ship.hull) this.result = 'wreck'
    else if (!this.fuel) this.result = 'empty'
    else if (flock.boss ? !flock.boss.health : !flock.remaining) this.result = 'won'
  }

  private checkDragons(actor: 'player' | 'missile', start: Vector3, end: Vector3, limit: number) {
    const { flock } = this
    for (let i = 0; i < flock.dragons.length; i++) {
      if (!flock.isAlive(i)) continue
      const position = flock.dragons[i].position
      const boss = flock.boss?.index === i
      if (boss && actor === 'missile' && this.hitBoss) continue
      const hit = boss
        ? sphereContact(start, end, this.oldDragons[i], position, 25)
        : dragonContact(start, end, this.oldDragons[i], position, actor)
      if (hit === null || hit > limit) continue
      // A broad target overlaps the same round for several ticks. Keep
      // the normal reload time and only award one hit per round.
      if (boss && actor === 'missile') this.hitBoss = true
      if (!flock.down(i)) {
        if (boss) this.events.push({ kind: 'bossHit', position: start.clone().lerp(end, hit) })
        continue
      }
      if (this.tracking === i) this.tracking = -1
      const ram = actor === 'player'
      if (ram) this.rams++
      else this.shots++
      this.events.push({ kind: ram ? 'ram' : 'shot', index: i, position: position.clone() })
    }
  }

  private forward(out: Vector3) {
    if (this.ship instanceof ReachFlight) {
      const target = this.tracking
      if (target === -1) return this.ship.gunDirection(out)
      const position = this.flock.dragons[target].position
      return out
        .subVectors(position, this.ship.position)
        .addScaledVector(this.flock.velocity(target), travelTime(out.length()))
        .normalize()
    }
    const { viewYaw: yaw, viewPitch: pitch } = this.ship
    const flat = Math.cos(pitch)
    return out.set(-Math.sin(yaw) * flat, Math.sin(pitch), -Math.cos(yaw) * flat)
  }

  private track(ramming: boolean) {
    const { ship, flock, aim, tracking } = this
    aim.subVectors(flock.dragons[tracking].position, ship.position)
    const distance = aim.length()
    // Give pursuit a little lead as the ship closes for a ram. For shots
    // keep the nose on the dragon and let the pilot choose when to fire.
    if (ramming)
      aim.addScaledVector(
        flock.velocity(tracking),
        Math.min(0.32, distance / Math.max(55, ship.speed)) + 0.085,
      )
    const yaw = Math.atan2(-aim.x, -aim.z) - ship.yaw
    const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    const tilt = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - ship.pitch
    const gain = (1 - Math.exp(-10 / hz)) / MathUtils.degToRad(0.12)
    ship.steer(-turn * gain, -tilt * gain)
  }

  // Project the sight at the reachable depth. An amber sight is a prediction
  // based on current velocity, so a dragon that banks away can still dodge.
  sight(point: Vector3) {
    const { ship, flock } = this
    this.forward(this.delta).multiplyScalar(range)
    this.end.addVectors(ship.position, this.delta)
    let fraction = this.ship.contacts.cityContact(ship.position, this.delta, 'missile') ?? 1
    let onTarget = false
    for (let i = 0; i < flock.dragons.length; i++) {
      if (!flock.isAlive(i)) continue
      const dragon = flock.dragons[i].position
      this.aim.copy(dragon).addScaledVector(flock.velocity(i), travelTime(ship.position.distanceTo(dragon)))
      const contact =
        i === flock.boss?.index
          ? sphereContact(ship.position, this.end, this.aim, this.aim, 25)
          : dragonContact(ship.position, this.end, this.aim, this.aim, 'missile')
      if (contact === null || contact > fraction) continue
      onTarget = true
      fraction = contact
    }
    point.copy(ship.position).addScaledVector(this.delta, fraction)
    return onTarget
  }
}
