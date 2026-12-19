import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }
import terrain from '../assets/city/terrain.json' with { type: 'json' }
import { cityContact, dragonContact, flightContact } from '../src/collision.ts'
import { bridge, touchesStructure } from './structure-mesh.ts'

const zero = new Vector3()

// Independent ray casts at the leading corners of a box on a sloping face.
function verticalLimit(x: number, z: number, half: number, direction: number) {
  const offset = new Vector3().fromArray(city.legacy.cityMeshTranslation)
  const vertices = terrain.vertices.map((p) =>
    new Vector3().fromArray(new Float32Array(p)).add(offset),
  )
  const ray = new Ray(new Vector3(), new Vector3(0, direction, 0))
  const hit = new Vector3()
  let distance = Infinity
  for (const dx of [-half, half]) {
    for (const dz of [-half, half]) {
      ray.origin.set(x + dx, -direction * 400, z + dz)
      for (const [a, b, c] of terrain.triangles) {
        if (ray.intersectTriangle(vertices[a], vertices[b], vertices[c], true, hit)) {
          distance = Math.min(distance, hit.distanceTo(ray.origin))
        }
      }
    }
  }
  return direction * (distance - 400 - half)
}

test('a missile crossing the entire bridge hits at its leading edge', () => {
  const start = new Vector3(0, 30, 50)
  const delta = new Vector3(0, 0, -500)
  const fraction = cityContact(start, delta, 'missile')
  assert.equal(fraction, (bridge.max.z + 1 - start.z) / delta.z)
  assert.deepEqual(start.toArray(), [0, 30, 50])
  assert.deepEqual(delta.toArray(), [0, 0, -500])
})

test('a vertical sweep through the island picks the nearest solid in either direction', () => {
  const down = cityContact(new Vector3(0, 100, -80), new Vector3(0, -500, 0), 'fallingDragon')
  const up = cityContact(new Vector3(0, -400, -80), new Vector3(0, 500, 0), 'missile')
  assert.ok(down !== null)
  const centre = new Vector3(0, 100 - down * 500, -80)
  assert.ok(centre.y < bridge.max.y) // the deck sags below its end points
  assert.ok(!touchesStructure(centre, 0.9999))
  assert.ok(touchesStructure(centre, 1.0001))
  assert.ok(up !== null && Math.abs(up * 500 - 400 - verticalLimit(0, -80, 1, 1)) < 1e-6)
})

test('the island rim follows the slope and clears the empty corners of the old boxes', () => {
  const start = new Vector3(285, 0, 0)
  const dive = new Vector3(0, -500, 0)
  for (const actor of ['camera', 'player'] as const) {
    const half = actor === 'player' ? 2 : 0.5
    const hit = flightContact(start, dive, actor)
    assert.ok(hit && hit.normal.x > .4 && hit.normal.y > .7)
    assert.ok(Math.abs(-500 * hit.fraction - verticalLimit(285, 0, half, -1)) < 1e-6)
    const touch = start.clone().addScaledVector(dive, hit.fraction)
    assert.equal(flightContact(touch, hit.normal, actor), null)
    assert.ok(flightContact(touch, dive, actor)!.fraction < 1e-10)
  }
  // This line goes through the former western ground box beyond the actual cliff.
  assert.equal(cityContact(new Vector3(-230, 0, 134), dive, 'missile'), null)
  assert.equal(cityContact(new Vector3(0, -200, 0), zero, 'fallingDragon'), 0)
  const cross = cityContact(new Vector3(400, -100, 0), new Vector3(-800, 0, 0), 'missile')
  assert.ok(cross !== null && cross > 0 && cross < 0.5)
})

test('city contact includes initial overlap, touching and the end of the sweep', () => {
  const face = new Vector3(0, 30, bridge.max.z + 1)
  const out = new Vector3(0, 0, 10)
  for (const actor of ['fallingDragon', 'missile'] as const) {
    assert.equal(cityContact(new Vector3(0, 30, -80), zero, actor), 0)
    assert.equal(cityContact(face, out, actor), 0)
    assert.equal(cityContact(face, new Vector3(10, 0, 0), actor), 0)
    assert.equal(cityContact(face.clone().add(out), out.clone().negate(), actor), 1)
    assert.equal(cityContact(face.clone().addScalar(0.001), out, actor), null)
    // Passing the origin crosses the malformed box and the broad partition only.
    assert.equal(cityContact(new Vector3(0, 0, -5), out, actor), null)
  }
})

test('tower passages stay open and impacts follow the tapered wall', () => {
  const opening = new Vector3(120, 111, 22)
  const through = new Vector3(90, 0, 0)
  assert.equal(flightContact(opening, through, 'player'), null)
  assert.equal(cityContact(opening, through, 'missile'), null)
  assert.equal(cityContact(new Vector3(165, 111, 22), through, 'fallingDragon'), null)
  const below = opening.clone().setY(100)
  const hit = flightContact(below, through, 'player')
  assert.ok(hit && hit.normal.y > 0.1 && hit.normal.x < -0.98)
  const centre = below.clone().addScaledVector(through, hit.fraction)
  assert.ok(!touchesStructure(centre, 1.9999))
  assert.ok(touchesStructure(centre, 2.0001))
  assert.equal(flightContact(centre, hit.normal, 'player'), null)
  assert.equal(cityContact(new Vector3(165, 100, 22), zero, 'missile'), 0)
})

test('two moving actors can collide between endpoints using their combined extents', () => {
  const start = new Vector3(-20, 10, 0)
  const end = new Vector3(20, 10, 0)
  const dragonStart = new Vector3(0, 10, -20)
  const dragonEnd = new Vector3(0, 10, 20)
  const paths = [start, end, dragonStart, dragonEnd] as const
  const original = paths.map((v) => v.clone())
  assert.equal(dragonContact(...paths, 'missile'), (20 - 8) / 40)
  assert.equal(dragonContact(...paths, 'player'), (20 - 9) / 40)
  assert.deepEqual(paths, original)
  // The same spatial crossing misses if the dragon reaches it too late.
  const lateStart = new Vector3(0, 10, -40)
  const lateEnd = new Vector3(0, 10, 0)
  assert.equal(dragonContact(start, end, lateStart, lateEnd, 'missile'), null)
})

test('dragon contacts include stationary overlap, tangency and the final instant', () => {
  const start = new Vector3(9, 0, 0)
  const end = new Vector3(9, 50, 0)
  const parallel = new Vector3(0, 50, 0)
  assert.equal(dragonContact(zero, zero, zero, zero, 'missile'), 0)
  assert.equal(dragonContact(start, end, zero, parallel, 'player'), 0)
  assert.equal(dragonContact(start, end, zero, parallel, 'missile'), null)
  assert.equal(dragonContact(end, start, zero, zero, 'player'), (50 - 9) / 50)
  assert.equal(dragonContact(new Vector3(10, 0, 0), start, zero, zero, 'player'), 1)
})
