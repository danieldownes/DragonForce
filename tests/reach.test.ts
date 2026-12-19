import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { createContacts } from '../src/collision.ts'
import { createReachCity } from '../src/reach-city.ts'
import { districts, districtSpacing, halfLength, reachPaths } from '../src/reach-paths.ts'
import { createReachTerrain } from '../src/reach-terrain.ts'
import { rank } from '../src/records.ts'

const solids = createReachTerrain().solids
const city = createReachCity()
const contacts = createContacts(solids, city.contact)

test('two patrols per district join smoothly and leave room for the wings', () => {
  assert.equal(reachPaths.length, districts.length * 2)
  for (const [index, route] of reachPaths.entries()) {
    const district = Math.floor(index / 2)
    const centre = (district - 2) * districtSpacing
    const nearby = solids.filter((box) => box.max.x > centre - 650 && box.min.x < centre + 650)
    for (const [i, curve] of route.entries()) {
      const next = route[(i + 1) % route.length]
      assert.ok(curve.v3.equals(next.v0))
      const incoming = curve.v3.clone().sub(curve.v2)
      const outgoing = next.v1.clone().sub(next.v0)
      assert.ok(incoming.distanceTo(outgoing) < 1e-9)
      for (const point of curve.getPoints(64)) {
        assert.ok(Math.abs(point.x - centre) < 600)
        assert.equal(
          city.contact(point, new Vector3(), 20, true),
          null,
          districts[district] + ' patrol ' + (index + 1),
        )
        for (const box of nearby) {
          if (point.x < box.min.x - 20 || point.x > box.max.x + 20) continue
          assert.ok(box.distanceToPoint(point) >= 20, districts[district] + ' patrol ' + (index + 1))
        }
      }
    }
  }
})

test('the river corridor and north ring are flyable, while the spans and ground stop actors', () => {
  const east = new Vector3(halfLength * 2, 0, 0)
  assert.equal(contacts.flightContact(new Vector3(-halfLength, 152, 0), east, 'player'), null)
  const bridge = contacts.flightContact(new Vector3(-halfLength, 175, 0), east, 'player')
  assert.ok(bridge && bridge.fraction > 0 && bridge.fraction < 0.15)
  const north = new Vector3(2 * districtSpacing, 156, -168)
  assert.ok(reachPaths.at(-1)!.some((c) => c.v0.equals(north)))
  assert.equal(
    contacts.flightContact(north.clone().setX(north.x - 260), new Vector3(520, 0, 0), 'player'),
    null,
  )
  const start = new Vector3(500, 100, 0)
  const down = new Vector3(0, -150, 0)
  for (const actor of ['missile', 'fallingDragon'] as const) {
    const hit = contacts.cityContact(start, down, actor)
    assert.ok(hit !== null && hit > 0 && hit < 1)
  }
})

test('the dome follows its curved profile and the bridge reflects its stepped widths', () => {
  const down = new Vector3(0, -120, 0)
  // Glass Gardens, 20 units off the centre of the 29-unit hemisphere.
  const dome = contacts.flightContact(new Vector3(districtSpacing + 20, 130, 128), down, 'camera')
  assert.ok(dome && dome.normal.x > 0.5 && dome.normal.y > 0.5)
  const height = 130 + down.y * dome.fraction
  assert.ok(Math.abs(height - (75.5 + Math.sqrt(29 ** 2 - 19.5 ** 2))) < 0.5)
  // At z = 5 the missile can pass the end of the wide deck before it
  // reaches the narrower superstructure, clear of the angled braces.
  const east = new Vector3(60, 0, 0)
  const deck = contacts.cityContact(new Vector3(-30, 168, 5), east, 'missile')
  const upper = contacts.cityContact(new Vector3(-30, 175, 5), east, 'missile')
  assert.ok(deck !== null && upper !== null && upper > deck)
  assert.equal(deck, 13 / 60)
})

test('Aurora Reach requires the boss and ranks patrols before remaining fuel', () => {
  const city = { fuel: 100, hull: 90, shots: 3, rams: 1 }
  const reach = { ...city, boss: true }
  const clear = { ...reach, shots: 10, fuel: 12 }
  const missed = { ...reach, shots: 1, rams: 0, fuel: 300 }
  const entries = [city, missed, reach, clear]
  assert.deepEqual(rank(entries), [city])
  assert.deepEqual(rank(entries, reachPaths.length + 1), [clear, reach, missed])
})
