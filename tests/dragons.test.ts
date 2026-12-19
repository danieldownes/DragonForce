import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import flights from '../assets/converted/data/flight-paths.json' with { type: 'json' }
import { createDragons } from '../src/dragons.ts'

// Parse the shipped rig and clip in Node. Only image decoding needs a browser.
const loader = new GLTFLoader().register(() => ({
  name: 'skip-image-decoding',
  loadTexture: async () => new THREE.Texture(),
}))
const bytes = readFileSync(new URL('../assets/converted/models/dragon/dragon.glb', import.meta.url))
const asset = await loader.parseAsync(new Uint8Array(bytes).buffer, '')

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
