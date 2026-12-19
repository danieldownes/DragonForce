import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }
import { cityContact, dragonContact } from '../src/collision.ts'

const bridge = city.partitions.find((p) => p.id === 'ryan')!.boxes[14]
const ground = city.partitions.find((p) => p.id === 'other')!.boxes[14]
const zero = new Vector3()

test('a missile crossing the entire bridge hits at its leading edge', () => {
  const start = new Vector3(0, 30, 50)
  const delta = new Vector3(0, 0, -500)
  const fraction = cityContact(start, delta, 'missile')
  assert.equal(fraction, (bridge.max[2] + 1 - start.z) / delta.z)
  assert.deepEqual(start.toArray(), [0, 30, 50])
  assert.deepEqual(delta.toArray(), [0, 0, -500])
})

test('a vertical sweep through the island picks the nearest solid in either direction', () => {
  const down = cityContact(new Vector3(0, 100, -80), new Vector3(0, -500, 0), 'fallingDragon')
  const up = cityContact(new Vector3(0, -400, -80), new Vector3(0, 500, 0), 'missile')
  assert.equal(down, (100 - bridge.max[1] - 1) / 500)
  assert.equal(up, (ground.min[1] - 1 + 400) / 500)
})

test('city contact includes initial overlap, touching and the end of the sweep', () => {
  const face = new Vector3(0, 30, bridge.max[2] + 1)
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
