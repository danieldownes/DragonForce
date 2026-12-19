import * as T from 'three'
import { createBossArt, createFireballs } from './reach-boss-art'
import type { Flight } from './flight'
import { halfLength } from './reach-paths'

const relative = new T.Vector3()
const motion = new T.Vector3()

// Contacts along a moving shot relative to a moving sphere. The large boss
// needs its own hit volume, independent of the 2004 dragon boxes.
export function sphereContact(
  from: T.Vector3,
  to: T.Vector3,
  old: T.Vector3,
  now: T.Vector3,
  radius: number,
) {
  relative.subVectors(from, old)
  motion.subVectors(to, now).sub(relative)
  const c = relative.lengthSq() - radius * radius
  if (c <= 0) return 0
  const a = motion.lengthSq()
  const b = relative.dot(motion)
  const d = b * b - a * c
  if (!a || b >= 0 || d < 0) return null
  const entry = (-b - Math.sqrt(d)) / a
  return entry <= 1 ? entry : null
}

type Fireball = { position: T.Vector3; velocity: T.Vector3 }
export class ReachBoss {
  readonly maxHealth = 15
  health = this.maxHealth
  active = false
  readonly velocity = new T.Vector3()
  readonly balls: Fireball[] = []
  private readonly fire = createFireballs()
  private readonly glow = new T.Mesh(
    new T.SphereGeometry(1, 16, 12),
    new T.MeshBasicMaterial({ color: 0xffda60, toneMapped: false }),
  )
  private readonly light = new T.PointLight(0xff5e12, 0, 85)
  private dragon!: T.Group
  private muzzle!: T.Object3D
  private elapsed = 0
  private nextShot = 1.2
  private readonly anchor = new T.Vector3()
  private readonly next = new T.Vector3()
  private readonly last = new T.Vector3()
  private readonly target = new T.Vector3()
  private readonly mouth = new T.Vector3()

  constructor(readonly index: number) {}

  attach(dragon: T.Group, group: T.Group) {
    this.dragon = dragon
    dragon.name = 'Vesper'
    dragon.scale.setScalar(8)
    createBossArt(dragon)
    this.muzzle = dragon.getObjectByName('Boss muzzle') ?? dragon
    this.glow.add(this.light)
    group.add(this.fire.group, this.glow)
  }

  reset() {
    this.health = this.maxHealth
    this.active = false
    this.elapsed = 0
    this.nextShot = 1.2
    this.balls.length = 0
    this.velocity.set(0, 0, 0)
    this.dragon.position.set(halfLength + 80, 162, 0)
    this.dragon.rotation.set(0, -Math.PI / 2, 0)
    this.dragon.visible = this.glow.visible = false
    this.fire.update(0, this.balls)
  }

  get charging() {
    return this.active && this.nextShot - this.elapsed < 0.85
  }

  wound() {
    if (!this.active) return false
    if (--this.health) return false
    this.active = this.glow.visible = false
    this.balls.length = 0
    this.fire.update(this.elapsed, this.balls)
    return true
  }

  // Called on the fixed mission clock. Only the encounter at the east
  // end is compulsory. Vesper keeps pace as the island falls behind.
  update(dt: number, ship: Flight, previous: T.Vector3) {
    const p = ship.position
    if (p.x < halfLength - 425 || !this.health) return false
    const first = !this.active
    this.active = this.dragon.visible = true
    this.elapsed += dt
    const t = this.elapsed
    const position = this.dragon.position
    this.last.copy(position)
    // Let short dodges move the sight across Vesper. Ease after the pilot
    // on longer pans to keep the fight in view near the corridor edges.
    if (first) this.anchor.copy(p)
    this.anchor.lerp(p, 1 - Math.exp(-2.6 * dt))
    // Dive into view over the eastern cliffs rather than materialising
    // directly in front of the player as they cross the last bridge.
    const dive = 460 * (1 - T.MathUtils.smoothstep(t, 0, 1.2))
    position.set(
      Math.max(halfLength + 80, p.x + 224),
      this.anchor.y + 7 * Math.sin(t * 0.56) + dive,
      this.anchor.z + 14 * Math.sin(t * 0.44),
    )
    this.velocity.subVectors(position, this.last).multiplyScalar(first ? 0 : 1 / dt)
    this.dragon.lookAt(p)
    this.dragon.rotateZ(0.05 * Math.cos(t * 0.44))
    this.muzzle.getWorldPosition(this.mouth)

    // Commit to a point before launch so a last-second dodge works.
    if (this.nextShot - t > 0.35) this.target.copy(p)
    this.glow.visible = this.charging
    if (this.charging) {
      const charge = 1 - (this.nextShot - t) / 0.85
      this.glow.position.copy(this.mouth)
      this.glow.scale.setScalar(1 + 5 * charge)
      this.light.intensity = 90 + 850 * charge
    }
    const launched = t >= this.nextShot
    if (launched) {
      this.nextShot += this.health > 6 ? 1.95 : 1.42
      this.target.x = p.x
      const velocity = this.target.clone().sub(this.mouth).normalize().multiplyScalar(195)
      velocity.x += Math.min(ship.speed, 20)
      this.balls.push({ position: this.mouth.clone(), velocity })
      this.glow.visible = false
    }

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i]
      this.next.copy(ball.position).addScaledVector(ball.velocity, dt)
      const hit = sphereContact(ball.position, this.next, previous, p, 9)
      const wall = ship.contacts.cityContact(
        ball.position,
        motion.subVectors(this.next, ball.position),
        'missile',
      )
      if (hit !== null && hit <= (wall ?? 1) && ship.hitCooldown <= 0) {
        ship.hull = Math.max(0, ship.hull - 25)
        ship.hitCooldown = 0.7
      }
      if (hit !== null || wall !== null || this.next.x < p.x - 32) this.balls.splice(i, 1)
      else ball.position.copy(this.next)
    }
    this.fire.update(t, this.balls)
    return launched
  }
}
