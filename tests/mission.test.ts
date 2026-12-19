import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Vector3 } from 'three'
import { CRUISE_SPEED, Flight } from '../src/flight.ts'
import { Mission, timeLeft } from '../src/mission.ts'

const tick = 1 / 60
const idle = { thrust: false, brake: false, horizontal: 0, vertical: 0 }
const thrust = { ...idle, thrust: true }
const spawn = new Vector3(0, 400, 0)

// Stationary targets isolate the mission rules. Use the actual flight model
// and city so the ship, the sight and the projectile share the same geometry.
function setup(...positions: Vector3[]) {
  const ship = new Flight()
  const dragons = positions.map(() => new Group())
  const fallen = new Set<number>()
  const flock = {
    dragons,
    update() {},
    velocity: () => new Vector3(),
    reset() {
      fallen.clear()
      dragons.forEach((dragon, i) => dragon.position.copy(positions[i]))
    },
    isAlive: (i: number) => !fallen.has(i),
    down(i: number) {
      assert.ok(!fallen.has(i), 'a downed dragon cannot be hit again')
      fallen.add(i)
      return true
    },
    get remaining() {
      return dragons.length - fallen.size
    },
  }
  const mission = new Mission(ship, flock)
  mission.reset(spawn, 0, 0)
  return { mission, ship, flock }
}

test('425 fuel lasts 8,500 ticks in hover or boost, with a single 30-second warning', () => {
  for (const fps of [30, 60, 144]) {
    const { mission } = setup(new Vector3(200, 400, 0))
    const input = fps === 60 ? { ...thrust, boost: true } : idle
    assert.equal(mission.fuel, 425)
    assert.equal(timeLeft(mission.fuel), '2:22')
    let warnings = 0
    const frames = (425 * fps) / 3
    for (let i = 1; i <= frames; i++) {
      assert.equal(mission.result, null)
      mission.update(1 / fps, input, false)
      if (mission.events.some((e) => e.kind === 'lowFuel')) {
        warnings++
        assert.equal(mission.fuel, 90)
        assert.equal(timeLeft(mission.fuel), '0:30')
      }
    }
    assert.equal(warnings, 1)
    assert.equal(mission.result, 'empty')
    assert.equal(mission.fuel, 0)
    assert.equal(timeLeft(mission.fuel), '0:00')
    mission.update(1, thrust, true)
    assert.equal(mission.fuel, 0)
    assert.deepEqual(mission.events, [])
  }
})

test('the cannon captures aim, adds 0.1 × tick² for 40 ticks and takes one tick to reload', () => {
  const { mission, ship } = setup(new Vector3(100, 400, 100))
  let distance = 0
  for (let n = 1; n <= 40; n++) {
    if (n === 2) ship.steer(750, 0) // turn 90° after launch
    mission.update(tick, idle, true)
    assert.equal(mission.bolt.age, n)
    assert.equal(mission.events.length, n === 1 ? 1 : 0)
    distance += 0.1 * n ** 2
    assert.equal(mission.bolt.position.x, 0)
    assert.ok(Math.abs(mission.bolt.position.z + distance) < 1e-8)
  }
  mission.update(tick, idle, true)
  assert.equal(mission.bolt.age, 0)
  assert.deepEqual(mission.events, [])
  mission.update(tick, idle, true)
  assert.deepEqual(mission.events, [{ kind: 'fire' }])
  assert.ok(Math.abs(mission.bolt.position.x - 0.1) < 1e-8)
})

test('a brief click between ticks fires once and a click during flight cannot queue a second shot', () => {
  const { mission } = setup(new Vector3(100, 400, 100))
  mission.pullTrigger()
  mission.update(tick / 2, idle, false)
  assert.equal(mission.bolt.age, 0)
  mission.update(tick / 2, idle, false)
  assert.deepEqual(mission.events, [{ kind: 'fire' }])
  mission.pullTrigger()
  mission.update(1, idle, false)
  assert.deepEqual(mission.events, [])
  assert.equal(mission.bolt.age, 0)
})

test('a single accelerating shot can down two dragons between its last two positions', () => {
  // The final sweep runs from z = -2054 to -2214. Neither endpoint overlaps either dragon.
  const { mission, flock } = setup(new Vector3(0, 400, -2100), new Vector3(0, 400, -2160))
  mission.update(39 * tick, idle, true)
  assert.equal(flock.remaining, 2)
  mission.update(tick, idle, false)
  assert.equal(mission.shots, 2)
  assert.equal(flock.remaining, 0)
  assert.equal(mission.result, 'won')
  assert.equal(mission.trackNext(), -1)
})

test('the bridge blocks shots and the sight, and follow-up shots skip the fallen dragon in front', () => {
  const { mission, flock } = setup(new Vector3(0, 30, -62), new Vector3(0, 30, -95))
  mission.reset(new Vector3(0, 30, 50), 0, 0)
  const sight = new Vector3()
  assert.equal(mission.sight(sight), true)
  assert.equal(sight.z, -54)
  mission.update(16 * tick, idle, true)
  assert.deepEqual(
    mission.events.map((e) => e.kind),
    ['fire', 'shot', 'wall'],
  )
  assert.equal(mission.sight(sight), false)
  assert.ok(sight.distanceTo(mission.bolt.position) < 1e-8)
  mission.update(1, idle, true)
  assert.equal(mission.shots, 1)
  assert.equal(flock.remaining, 1)
  assert.equal(mission.trackNext(), 1)
  assert.equal(mission.result, null)
})

test('a ram uses the moving ship position, leaves hull intact and counts only once', () => {
  const { mission, ship, flock } = setup(new Vector3(129, 400, 40), new Vector3())
  mission.reset(new Vector3(120, 400, 70), 0, 0)
  mission.update(1, thrust, false)
  assert.equal(ship.hull, 100)
  assert.equal(ship.speed, CRUISE_SPEED)
  assert.equal(mission.rams, 1)
  assert.equal(mission.shots, 0)
  assert.equal(flock.isAlive(1), true)
  assert.deepEqual(mission.events, [{ kind: 'ram', index: 0, position: new Vector3(129, 400, 40) }])
})

test('the last kill wins immediately and reset restores the ship, targets, weapon and clock', () => {
  const { mission, ship, flock } = setup(new Vector3(0, 400, -9), new Vector3(0, 400, -20))
  ship.hull = 30
  mission.trackNext()
  mission.update(1, idle, true)
  assert.equal(mission.result, 'won')
  assert.equal(mission.rams, 1)
  assert.equal(mission.shots, 1)
  assert.equal(mission.tracking, -1)
  assert.ok(mission.fuel > 422)
  mission.reset(spawn, 0, 0)
  assert.equal(mission.result, null)
  assert.equal(mission.fuel, 425)
  assert.equal(ship.hull, 100)
  assert.equal(flock.remaining, 2)
  assert.equal(mission.bolt.age, 0)
  assert.equal(mission.rams + mission.shots, 0)
  assert.deepEqual(mission.events, [])
})

test('a last ram cannot rescue a ship that runs out of fuel or hull on the same tick', () => {
  const { mission, ship, flock } = setup(new Vector3(0, 30, -69))
  mission.update(8499 * tick, idle, false)
  assert.equal(mission.fuel, 0.05)
  flock.dragons[0].position.copy(ship.position)
  mission.update(tick, idle, false)
  assert.equal(mission.rams, 1)
  assert.equal(mission.result, 'empty')

  // A fatal impact with the original bridge coincides with a dragon touching the tail.
  mission.reset(new Vector3(0, 30, -77), 0, 0)
  ship.hull = 10
  ship.speed = CRUISE_SPEED
  mission.update(tick, thrust, false)
  assert.equal(mission.rams, 1)
  assert.equal(ship.hull, 0)
  assert.equal(mission.result, 'wreck')
})
