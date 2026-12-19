import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Group, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }
import { BOOST_SPEED, CHASE_DISTANCE, CHASE_HEIGHT, CRUISE_SPEED, Flight } from '../src/flight.ts'

const idle = { thrust: false, brake: false, horizontal: 0, vertical: 0 }
const thrust = { ...idle, thrust: true }
const boost = { ...thrust, boost: true }
const spawn = new Vector3(0, 400, 0)
const bridge = city.partitions.find((p) => p.id === 'ryan')!.boxes[14]
const playerRadius = city.legacy.actorHalfExtents.player[2]

function near(actual: number, expected: number, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be near ${expected}`)
}

test('mouse motion is applied once, clamps pitch and leaves no residual turn', () => {
  const f = new Flight()
  f.reset(spawn, 0, 0)
  f.steer(100, -100)
  f.update(1 / 60, idle)
  assert.ok(f.bank < 0)
  f.update(0.5, idle)
  near(f.yaw, MathUtils.degToRad(-12))
  near(f.pitch, MathUtils.degToRad(12))
  near(f.bank, 0)
  near(f.position.distanceTo(spawn), 0)
  f.steer(0, -1000)
  near(f.pitch, MathUtils.degToRad(75))
  f.steer(0, 2000)
  near(f.pitch, MathUtils.degToRad(-75))
})

test('levelling preserves yaw, cancels on pitch input and resets cleanly', () => {
  const f = new Flight()
  f.reset(spawn, 2, 1)
  f.level()
  f.update(0.2, idle)
  near(f.pitch, 0.5)
  f.steer(0, -100)
  f.update(0.5, idle)
  near(f.pitch, 0.5 + MathUtils.degToRad(12))
  f.level()
  f.update(0.4, idle)
  near(f.pitch, 0)
  near(f.yaw, 2)
  f.level()
  f.update(2, { ...thrust, vertical: 1, horizontal: 1 })
  near(f.pitch, MathUtils.degToRad(75))
  near(f.bank, -MathUtils.degToRad(18))
  f.steer(20, 20)
  f.reset(spawn, 0, -1)
  f.update(1, idle)
  near(f.pitch, -1)
  near(f.yaw, 0)
  near(f.bank, 0)
  near(f.speed, 0)
  near(f.position.distanceTo(spawn), 0)
})

test('thrust, coasting, braking and keyboard turns are stable across frame rates', () => {
  const turns: Vector3[] = []
  for (const hz of [30, 60, 144]) {
    const f = new Flight()
    f.reset(spawn, 0, 0)
    for (let i = 0; i < hz; i++) f.update(1 / hz, thrust)
    near(f.speed, CRUISE_SPEED)
    near(f.position.z, -CRUISE_SPEED / 2)
    for (let i = 0; i < hz; i++) f.update(1 / hz, idle)
    assert.equal(f.speed, 0)
    near(f.position.z, -CRUISE_SPEED)
    f.update(1, boost)
    near(f.speed, BOOST_SPEED)
    for (let i = 0; i < hz / 2; i++) f.update(1 / hz, { ...boost, brake: true })
    assert.equal(f.speed, 0)
    near(f.position.z, -CRUISE_SPEED - BOOST_SPEED * 0.75)
    f.reset(spawn, 0, 0)
    for (let i = 0; i < hz; i++) f.update(1 / hz, { ...thrust, horizontal: 1 })
    near(f.yaw, -Math.PI / 2)
    assert.ok(f.position.x > 0)
    turns.push(f.position.clone())
  }
  for (const turn of turns) near(turn.distanceTo(turns[0]), 0, 0.001)
})

test('a frontal cruise impact costs 25, turns the view smoothly and flies clear', () => {
  const f = new Flight()
  const ship = new Group()
  const camera = new PerspectiveCamera()
  f.reset(new Vector3(0, 30, -40), 0, 0)
  f.update(1.2, thrust)
  assert.equal(f.hull, 75)
  assert.ok(f.hitCooldown > 0.95 && f.hitCooldown <= 1)
  assert.ok(f.position.z > bridge.max[2] + playerRadius)
  assert.ok(f.speed > 0 && f.speed < CRUISE_SPEED)
  near(Math.cos(f.yaw), -1)
  f.pose(ship, camera, false)
  assert.ok(camera.getWorldDirection(new Vector3()).z < -0.99)
  const contactZ = f.position.z
  f.update(0.25, thrust)
  f.pose(ship, camera, false)
  near(camera.getWorldDirection(new Vector3()).z, 1)
  assert.ok(f.position.z > contactZ + 7)
  f.update(1, thrust)
  near(f.speed, CRUISE_SPEED)
  near(f.hitCooldown, 0)
  assert.equal(f.hull, 75)
})

test('a boosted oblique impact preserves the tangent and sends the ship away from the bridge', () => {
  const f = new Flight()
  f.reset(new Vector3(0, 30, -50), -Math.PI / 6, 0)
  f.update(1, boost)
  assert.ok(f.position.z > bridge.max[2] + playerRadius)
  assert.ok(f.position.x > 20 && f.speed > CRUISE_SPEED)
  near(f.yaw, (-5 * Math.PI) / 6)
  assert.ok(f.hull < 75)
  f.reset(new Vector3(0, 0, 10), 0, 0)
  f.update(1, thrust)
  near(f.position.z, 10 - CRUISE_SPEED / 2)
  assert.equal(f.hull, 100)
})

test('a steep dive bounces off the island floor without inverting or exceeding the clamp', () => {
  const f = new Flight()
  f.reset(new Vector3(), 0, -Math.PI / 2)
  f.update(0.55, thrust)
  near(f.pitch, MathUtils.degToRad(75))
  assert.ok(f.hull < 100 && f.hull > 75)
  f.update(0.5, thrust)
  assert.ok(f.position.y > 0)
  near(f.viewPitch, f.pitch)
})

test('holding thrust into the mid tower corner escapes after one hit without entering solid boxes', () => {
  const f = new Flight()
  const solids = city.partitions.flatMap((p) =>
    p.boxes
      .filter((b) => b.role === 'solid')
      .map((b) => new Box3(new Vector3().fromArray(b.min), new Vector3().fromArray(b.max))),
  )
  const player = new Box3()
  const size = new Vector3().fromArray(city.legacy.actorHalfExtents.player).multiplyScalar(2)
  // Inside the ring of beams at mid 26–29, aimed at the corner of 26 and 29.
  // The opposing beams leave just under 19 units of usable space along Z.
  f.reset(new Vector3(8, 39, 108), MathUtils.degToRad(61), 0)
  let impact: Vector3 | undefined
  let hits = 0
  for (let i = 0; i < 360; i++) {
    const hull = f.hull
    f.update(1 / 120, thrust)
    player.setFromCenterAndSize(f.position, size)
    assert.ok(!solids.some((box) => player.intersectsBox(box)), `penetration at step ${i}`)
    if (f.hull < hull) {
      impact = f.position.clone()
      hits++
    }
  }
  assert.equal(hits, 1)
  assert.ok(impact && f.position.distanceTo(impact) > 90)
  near(f.speed, CRUISE_SPEED)
  near(f.hitCooldown, 0)
})

test('slow collisions have a damage floor and repeated contact has one second of protection', () => {
  const f = new Flight()
  f.reset(new Vector3(0, 30, -77.4), 0, 0)
  f.update(0.1, thrust)
  assert.equal(f.hull, 95)
  f.steer(1500, 0)
  f.update(0.1, thrust)
  assert.equal(f.hull, 95)
  assert.ok(f.hitCooldown < 0.9)
  assert.ok(f.position.z > bridge.max[2] + playerRadius)
})

test('separate hits destroy the ship, freeze motion and clear on reset', () => {
  const f = new Flight()
  f.reset(new Vector3(0, 30, -40), 0, 0)
  for (let i = 1; i <= 4; i++) {
    f.update(1.2, thrust)
    assert.equal(f.hull, 100 - i * 25)
    if (f.hull) {
      f.update(1.1, idle)
      f.position.set(0, 30, -40)
      f.steer(1500, 0)
    }
  }
  const stopped = f.position.clone()
  f.update(1, boost)
  near(f.speed, 0)
  near(f.position.distanceTo(stopped), 0)
  f.reset(spawn, 0, 0)
  near(f.hull, 100)
  near(f.hitCooldown, 0)
  near(f.viewYaw, 0)
})

test('bank affects the ship alone and toggling views preserves the sight line', () => {
  const f = new Flight()
  const ship = new Group()
  const camera = new PerspectiveCamera(56, 16 / 9, 0.1, 2000)
  f.reset(spawn, 0, 0)
  f.pose(ship, camera, false)
  near(camera.position.z, CHASE_DISTANCE)
  near(camera.position.y - spawn.y, CHASE_HEIGHT)
  f.update(0.3, { ...idle, horizontal: 1, vertical: 1 })
  f.pose(ship, camera, false)
  assert.ok(ship.visible && ship.rotation.z < 0)
  const aim = camera.getWorldDirection(new Vector3())
  near(aim.distanceTo(new Vector3(0, 0, -1).applyQuaternion(ship.quaternion)), 0)
  near(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y, 0)
  f.pose(ship, camera, true)
  assert.ok(!ship.visible)
  near(camera.position.distanceTo(f.position), 0)
  near(camera.getWorldDirection(new Vector3()).distanceTo(aim), 0)
})

test('the chase camera retracts before a wall and eases back into open space', () => {
  const f = new Flight()
  const ship = new Group()
  const camera = new PerspectiveCamera()
  f.reset(new Vector3(0, 27, -100), 0, 0)
  f.pose(ship, camera, false)
  assert.ok(camera.position.z < bridge.min[2])
  const shortened = camera.position.z - f.position.z
  f.steer(1500, 0)
  f.update(0.01, idle)
  f.pose(ship, camera, false)
  const recovering = f.position.z - camera.position.z
  assert.ok(shortened < recovering && recovering < CHASE_DISTANCE)
  f.update(0.4, idle)
  f.pose(ship, camera, false)
  near(f.position.z - camera.position.z, CHASE_DISTANCE)
})
