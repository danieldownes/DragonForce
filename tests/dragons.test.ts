import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { touchesStructure } from './structure-mesh.ts'
import flights from '../assets/converted/data/flight-paths.json' with { type: 'json' }
import { createDragons } from '../src/dragons.ts'
import { Flight, heading, pitch, spawn } from '../src/flight.ts'
import { Mission } from '../src/mission.ts'
import { arrival, duration } from '../src/sequence.ts'

// Parse the shipped rig and clip in Node. Only image decoding needs a browser.
const loader = new GLTFLoader().register(() => ({
  name: 'skip-image-decoding',
  loadTexture: async () => new THREE.Texture(),
}))
const bytes = readFileSync(new URL('../assets/dragons/draconian.glb', import.meta.url))
const asset = await loader.parseAsync(new Uint8Array(bytes).buffer, '')

test('a pilot can win from the island approach with a ram and three shots on the four actual routes', () => {
  const flock = createDragons(asset)
  const flight = new Flight()
  const mission = new Mission(flight, flock)
  mission.reset(spawn, heading, pitch)
  const downed = new Set<number>()
  for (let i = 0; i < 60 * 30 && !mission.result; i++) {
    // F to acquire each target. Hold thrust to intercept the first, then
    // release it and fire at the others without teleporting or editing routes.
    if (mission.tracking === -1) mission.trackNext()
    const shooting = mission.rams > 0
    mission.update(1 / 60, { thrust: !shooting, horizontal: 0, vertical: 0, brake: false }, shooting)
    for (const event of mission.events) {
      if (event.kind === 'ram' || event.kind === 'shot') downed.add(event.index)
    }
  }
  assert.equal(mission.result, 'won')
  assert.equal(mission.rams, 1)
  assert.equal(mission.shots, 3)
  assert.equal(downed.size, 4)
  assert.equal(flock.remaining, 0)
  assert.ok(flight.hull > 0 && mission.fuel > 0)
})

test('the approach joins the same dragon positions as skipping the intro', () => {
  const flock = createDragons(asset)
  const poses = flock.dragons.map((d) => d.position.clone())
  flock.update(arrival - duration)
  for (let i = 0; i < (duration - arrival) * 60; i++) flock.update(1 / 60)
  flock.dragons.forEach((dragon, i) => assert.ok(dragon.position.distanceTo(poses[i]) < 1e-6))
})

test('each dragon starts on its own path and advances at the legacy parameter rate', () => {
  const scene = createDragons(asset)
  assert.equal(scene.dragons.length, 4)
  scene.dragons.forEach((dragon, i) => {
    assert.deepEqual(dragon.position.toArray(), flights.paths[i].segments[0][0])
    assert.equal(dragon.parent, scene.group)
  })
  scene.update(1 / 0.3)
  scene.dragons.forEach((dragon, i) => {
    assert.deepEqual(dragon.position.toArray(), flights.paths[i].segments[1][0])
  })
  scene.reset()
  scene.update(7 / 0.3)
  assert.deepEqual(scene.dragons[0].position.toArray(), flights.paths[0].segments[0][0])
})

test('the four instances animate independent skeletons with staggered, resettable wingbeats', () => {
  const scene = createDragons(asset)
  const wings = scene.dragons.map((d) => d.getObjectByName('Bone09_pose')!)
  const initial = wings.map((wing) => wing.quaternion.clone())
  const skeletons = scene.dragons.map((dragon) => {
    const mesh = dragon.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh
    assert.equal(mesh.frustumCulled, false)
    assert.ok(mesh.skeleton.bones.every((bone) => dragon.getObjectById(bone.id) === bone))
    return mesh.skeleton
  })
  assert.equal(new Set(skeletons).size, 4)
  assert.equal(new Set(initial.map((q) => q.toArray().join())).size, 4)
  scene.update(0.25)
  wings.forEach((wing, i) => assert.ok(wing.quaternion.angleTo(initial[i]) > 0.01))
  scene.reset()
  wings.forEach((wing, i) => assert.deepEqual(wing.quaternion.toArray(), initial[i].toArray()))
})

test('path tracking and banking are frame-rate independent even through the fourth path dive', () => {
  const a = createDragons(asset)
  const b = createDragons(asset)
  const previous = a.dragons.map((dragon) => dragon.quaternion.clone())
  for (let frame = 0; frame < 2220; frame++) {
    a.update(1 / 60)
    a.dragons.forEach((dragon, i) => {
      assert.ok(previous[i].angleTo(dragon.quaternion) < THREE.MathUtils.degToRad(7))
      assert.ok(Math.abs(dragon.rotation.z) <= 0.68)
      previous[i].copy(dragon.quaternion)
    })
  }
  b.update(37)
  a.dragons.forEach((dragon, i) => {
    assert.ok(dragon.position.distanceTo(b.dragons[i].position) < 1e-8)
    assert.ok(dragon.quaternion.angleTo(b.dragons[i].quaternion) < 1e-6)
  })
})

test('flight guides start hidden and can be toggled without hiding the dragons', () => {
  const scene = createDragons(asset)
  const paths = scene.group.getObjectByName('Flight paths')!
  assert.equal(paths.visible, false)
  scene.setPaths(true)
  assert.equal(paths.visible, true)
  const lines = paths.children.filter((c) => c.type === 'Line') as THREE.Line[]
  assert.equal(lines.length, 4)
  lines.forEach((line) => assert.ok(line.geometry.getAttribute('lineDistance').count > 0))
  scene.setPaths(false)
  assert.equal(paths.visible, false)
  assert.ok(scene.dragons.every((dragon) => dragon.visible))
})

test('each takedown counts once, hides only its route and leaves stable pivots for respawn', () => {
  const scene = createDragons(asset)
  const dragons = [...scene.dragons]
  scene.setPaths(true)
  const paths = scene.group.getObjectByName('Flight paths')!
  assert.equal(scene.remaining, 4)
  for (const i of [2, 1, 3, 0]) {
    const previous: number = scene.remaining
    assert.equal(scene.isAlive(i), true)
    assert.equal(scene.down(i), true)
    assert.equal(scene.down(i), false)
    assert.equal(scene.remaining, previous - 1)
    assert.equal(scene.isAlive(i), false)
    paths.children.forEach((line, j) => assert.equal(line.visible, scene.isAlive(j)))
  }
  scene.update(30)
  assert.equal(scene.remaining, 0)
  assert.equal(scene.down(0), false)
  assert.equal(dragons[3].visible, false)
  assert.ok(dragons[3].position.y < -400)
  scene.reset()
  assert.equal(scene.remaining, 4)
  dragons.forEach((dragon, i) => {
    assert.equal(scene.dragons[i], dragon)
    assert.ok(scene.isAlive(i) && dragon.visible && paths.children[i].visible)
    assert.deepEqual(dragon.position.toArray(), flights.paths[i].segments[0][0])
  })
})

test('aiming velocity follows the cubic in units per second without crossing loop gaps', () => {
  const scene = createDragons(asset)
  const [p0, p1] = flights.paths[0].segments[0].map((v) => new THREE.Vector3().fromArray(v))
  const expected = p1.sub(p0).multiplyScalar(3 * 0.3)
  scene.update(7 / 0.3)
  assert.ok(scene.velocity(0).distanceTo(expected) < 1e-8)
  scene.update(0.8)
  const start = scene.dragons[0].position.clone()
  const velocity = scene.velocity(0)
  scene.update(1e-6)
  const measured = scene.dragons[0].position.clone().sub(start).multiplyScalar(1e6)
  assert.ok(measured.distanceTo(velocity) < 0.0001)
})

test('a falling dragon keeps its incoming momentum, rolls locally and stops flapping', () => {
  const scene = createDragons(asset)
  const dragon = scene.dragons[0]
  const origin = dragon.position.clone()
  const wing = dragon.getObjectByName('Bone09_pose')!
  const initialWing = wing.quaternion.clone()
  const expectedRotation = dragon.clone(false).rotateZ(7 * 0.005).quaternion
  const [a, b, c, d] = flights.paths[0].segments[0].map((v) => new THREE.Vector3().fromArray(v))
  const step = new THREE.CubicBezierCurve3(a, b, c, d).getPoint(0.005).sub(origin).multiplyScalar(1.6)
  scene.down(0)
  assert.ok(scene.velocity(0).distanceTo(step.clone().multiplyScalar(60)) < 1e-8)
  scene.velocity(0).set(0, 0, 0) // A caller using the returned vector must not change the fall.
  scene.update(1 / 60)
  step.y -= 0.0075
  assert.ok(dragon.position.distanceTo(origin.add(step)) < 1e-8)
  assert.ok(dragon.quaternion.angleTo(expectedRotation) < 1e-6)
  assert.deepEqual(wing.quaternion.toArray(), initialWing.toArray())
})

test('short and long frames stop on the same building with the original falling box', () => {
  let first: THREE.Vector3 | undefined
  for (const hz of [1, 30, 144]) {
    const scene = createDragons(asset)
    const dragon = scene.dragons[0]
    scene.down(0)
    for (let i = 0; i < hz; i++) scene.update(1 / hz)
    assert.equal(dragon.visible, true)
    first ??= dragon.position.clone()
    // The curved fall uses shorter chords at 144 Hz on a slanted wall.
    assert.ok(first.distanceTo(dragon.position) < 0.001)
    assert.ok(touchesStructure(dragon.position, 1.0001))
    assert.ok(!touchesStructure(dragon.position, 0.9999))
    assert.equal(scene.velocity(0).length(), 0)
    const position = dragon.position.clone()
    const rotation = dragon.quaternion.clone()
    scene.update(10)
    assert.ok(position.equals(dragon.position) && rotation.equals(dragon.quaternion))
  }
})

test('the fourth dragon can fly through its archived tower overlap until it is downed', () => {
  const scene = createDragons(asset)
  scene.update(28)
  assert.equal(scene.remaining, 4)
  const position = scene.dragons[3].position.clone()
  scene.down(3)
  scene.update(1)
  assert.ok(scene.dragons[3].position.equals(position))
  assert.equal(scene.velocity(3).length(), 0)
})
