import assert from 'node:assert/strict'
import test from 'node:test'
import { AnimationClip, Group, PerspectiveCamera, Vector3 } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { createDragons } from '../src/dragons.ts'
import { createFallCamera } from '../src/fall-camera.ts'
import { flightContact } from '../src/collision.ts'

// The camera follows the route pivot, independently of the skinned model.
const rig = { scene: new Group(), animations: [new AnimationClip('test', 2, [])] } as GLTF
test('a final takedown tracks the rolling dragon through its fall and landing', () => {
  for (const [aspect, fov] of [
    [16 / 9, 56],
    [0.48, 92],
  ]) {
    const flock = createDragons(rig)
    flock.update(16.25)
    flock.down(3)
    const dragon = flock.dragons[3]
    const origin = dragon.position.clone()
    const camera = new PerspectiveCamera(fov, aspect, 0.2, 10000)
    const shot = createFallCamera(camera, flock, 3, false)
    assert.ok(origin.equals(dragon.position))
    for (let i = 0; i < 270; i++) {
      flock.update(1 / 60, shot.dragon)
      shot.update(1 / 60)
      camera.updateMatrixWorld()
      const projected = dragon.position.clone().project(camera)
      assert.ok(Math.abs(projected.x) < 0.3 && Math.abs(projected.y) < 0.3 && Math.abs(projected.z) < 1)
      const offset = camera.position.clone().sub(dragon.position)
      assert.ok(offset.length() > 15)
      assert.ok((flightContact(dragon.position, offset, 'camera')?.fraction ?? 1) > 0.99)
      assert.ok(Math.abs(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y) < 1e-6)
    }
    assert.ok(dragon.position.y < origin.y - 50)
    assert.equal(flock.velocity(3).length(), 0)
  }
})

test('a tracked dragon stays visible below the ordinary fall limit', () => {
  const flock = createDragons(rig)
  flock.update(26.66)
  flock.down(2)
  const dragon = flock.dragons[2]
  flock.update(5, dragon)
  assert.ok(dragon.position.y < -450)
  assert.ok(dragon.visible)
})
