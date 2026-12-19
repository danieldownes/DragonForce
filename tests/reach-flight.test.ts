import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { MathUtils, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Flight } from '../src/flight.ts'
import { Mission, startFuel } from '../src/mission.ts'
import { createReach } from '../src/reach.ts'
import { districts } from '../src/reach-paths.ts'

test('a pilot can clear all five Aurora Reach districts on one tank', async () => {
  const loader = new GLTFLoader().register(() => ({
    name: 'skip-image-decoding',
    loadTexture: async () => new Texture(),
  }))
  const bytes = readFileSync(new URL('../assets/converted/models/dragon/dragon.glb', import.meta.url))
  const model = await loader.parseAsync(new Uint8Array(bytes).buffer, '')
  const { flock, spawn, heading, pitch } = createReach(model)
  const flight = new Flight()
  flight.contacts = flock.contacts
  const mission = new Mission(flight, flock)
  mission.reset(spawn, heading, pitch)
  assert.equal(mission.fuel, startFuel)
  assert.equal(flock.remaining, 10)

  const hover = { thrust: false, brake: false, horizontal: 0, vertical: 0 }
  for (const [i, district] of districts.entries()) {
    if (i > 0) {
      // Press R and steer back along the river. Shift+W and then S cover
      // one district (1,040 units), including acceleration and braking.
      flight.level()
      const turn = flight.yaw - heading
      flight.steer(Math.atan2(Math.sin(turn), Math.cos(turn)) / MathUtils.degToRad(0.12), 0)
      mission.update(0.4, hover, false)
      mission.update(9.7, { ...hover, thrust: true, boost: true }, false)
      mission.update(0.5, { ...hover, brake: true }, false)
    }

    // Hover on the approach, press F for each dragon and hold Space.
    const expected = 2 * (i + 1)
    while (!mission.result && mission.shots < expected) {
      if (mission.tracking === -1) mission.trackNext()
      mission.update(1 / 60, hover, true)
    }
    assert.equal(mission.shots, expected, district)
  }
  assert.equal(mission.result, 'won')
  assert.equal(flock.remaining, 0)
  assert.equal(flight.hull, 100)
  assert.ok(mission.fuel > 0 && mission.fuel < startFuel)
})
