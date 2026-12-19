import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Texture, Vector3, PerspectiveCamera } from 'three'
import { createFallCamera } from '../src/fall-camera.ts'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Mission, startFuel } from '../src/mission.ts'
import { createReach } from '../src/reach.ts'
import { ReachFlight } from '../src/reach-flight.ts'
import { halfLength } from '../src/reach-paths.ts'

const loader = new GLTFLoader().register(() => ({
  name: 'skip-image-decoding',
  loadTexture: async () => new Texture(),
}))
const bytes = readFileSync(new URL('../assets/dragons/draconian.glb', import.meta.url))
const model = await loader.parseAsync(new Uint8Array(bytes).buffer, '')
const { flock, spawn, heading, pitch } = createReach(model)
const idle = { thrust: false, brake: false, horizontal: 0, vertical: 0 }
const tick = 1 / 60

function launch() {
  const flight = new ReachFlight()
  flight.contacts = flock.contacts
  flight.reset(spawn, heading, pitch)
  return flight
}

test('idle flight crosses the valley and keeps going east past the final district', () => {
  const flight = launch()
  for (let i = 0; i < 90 * 60; i++) {
    const x = flight.position.x
    flight.update(tick, idle)
    assert.ok(flight.position.x > x)
    assert.ok(Math.abs(flight.bank) < 0.001)
  }
  assert.ok(flight.position.x > halfLength)
  assert.equal(flight.hull, 100)
})

test('holding the brake slows the ship while it keeps moving forward', () => {
  const flight = launch()
  flight.update(2, idle)
  const cruise = flight.speed
  const brake = { ...idle, brake: true }
  flight.update(3, brake)
  assert.ok(flight.speed > 0 && flight.speed < cruise)
  const x = flight.position.x
  flight.update(tick, brake)
  assert.ok(flight.position.x > x)
})

test('mouse and keyboard pan within the corridor while the ship keeps moving forward', () => {
  const flight = launch()
  flight.steer(40, -40)
  flight.update(0.5, idle)
  const start = flight.position.clone()
  assert.ok(start.y > spawn.y && start.z > spawn.z)
  const pan = { ...idle, horizontal: 1, vertical: 1 }
  flight.update(5, pan)
  const { x, y, z } = flight.position
  assert.ok(y > start.y && z > start.z)
  flight.update(1, pan)
  assert.ok(flight.position.x > x)
  assert.ok(Math.abs(flight.position.y - y) < 0.001)
  assert.ok(Math.abs(flight.position.z - z) < 0.001)
  assert.ok(Math.abs(flight.bank) < 0.001)
})

test('F locks only ahead and the gun can clear patrols after missed dragons', () => {
  const flight = launch()
  const mission = new Mission(flight, flock)
  mission.reset(spawn, heading, pitch)
  // Pass the first district without firing, then hold Space on each lock.
  for (let i = 0; i < 36 * 60; i++) {
    if (mission.tracking === -1 && i % 30 === 0) mission.trackNext()
    if (mission.tracking !== -1) {
      assert.ok(flock.dragons[mission.tracking].position.x > flight.position.x)
    }
    mission.update(tick, idle, i >= 16 * 60 && mission.tracking !== -1)
  }
  assert.equal(mission.result, null)
  assert.ok(flock.isAlive(0) && flock.isAlive(1))
  assert.ok(mission.shots >= 2)
  assert.equal(flight.yaw, heading)
  assert.ok(mission.fuel > 0 && mission.fuel < startFuel)
})

test('Vesper telegraphs fireballs, damages a stationary target and resets on replay', () => {
  const flight = launch()
  const mission = new Mission(flight, flock)
  const boss = flock.boss!
  mission.reset(new Vector3(2080, 152, 0), heading, pitch)
  let charged = false
  let incoming = false
  for (let i = 0; i < 60 * 25 && !mission.result; i++) {
    mission.update(tick, idle, false)
    if (boss.charging) charged = true
    if (boss.balls.length) {
      assert.ok(charged)
      incoming = true
    }
  }
  assert.ok(incoming)
  assert.equal(mission.result, 'wreck')
  mission.reset(spawn, heading, pitch)
  assert.equal(boss.active, false)
  assert.equal(boss.balls.length, 0)
  assert.equal(boss.health, boss.maxHealth)
  assert.equal(flock.dragons[boss.index].visible, false)
  assert.equal(flight.hull, 100)
})

test('manual fire can beat Vesper with a small mouse dodge for each fireball', () => {
  const flight = launch()
  const mission = new Mission(flight, flock)
  const boss = flock.boss!
  mission.reset(new Vector3(2080, 152, 0), heading, pitch)
  let dodgeAt = -1
  let dx = 50
  let rounds = 0
  for (let i = 0; i < 20 * 60 && !mission.result; i++) {
    if (i === dodgeAt) {
      flight.steer(dx, 0)
      dx = -dx
    }
    // Hold Space without locking. Allow 200 ms to react to each launch.
    mission.update(tick, idle, boss.active)
    for (const event of mission.events) {
      if (event.kind === 'fireball') dodgeAt = i + 12
      if (event.kind === 'fire') rounds++
    }
  }
  assert.equal(mission.tracking, -1)
  assert.equal(mission.result, 'won')
  assert.ok(boss.maxHealth / rounds >= 2 / 3)
})

test('a single pass can skip every patrol, dodge and beat the boss on the original fuel limit', () => {
  const flight = launch()
  const mission = new Mission(flight, flock)
  const boss = flock.boss!
  mission.reset(spawn, heading, pitch)
  let rounds = 0,
    hits = 0,
    attacks = 0
  for (let i = 0; i < 8500 && !mission.result; i++) {
    if (boss.active && mission.tracking === -1) assert.equal(mission.trackNext(), boss.index)
    const horizontal = boss.active ? (Math.floor(i / 60) % 2 ? -1 : 1) : 0
    mission.update(tick, { ...idle, horizontal }, boss.active)
    for (const event of mission.events) {
      if (event.kind === 'fire') rounds++
      if (event.kind === 'fireball') attacks++
      if (event.kind === 'bossHit' || event.kind === 'shot') hits++
    }
    assert.ok(hits <= rounds)
  }
  assert.equal(mission.result, 'won')
  assert.ok(mission.fuel > 0 && flight.hull > 0 && attacks >= 4)
  assert.equal(mission.shots, 1)
  assert.equal(flock.remaining, 10)
  assert.equal(hits, boss.maxHealth)
  assert.equal(boss.balls.length, 0)
  const camera = new PerspectiveCamera(56, 16 / 9, 0.2, 10000)
  const shot = createFallCamera(camera, flock, boss.index, false)
  const start = shot.dragon.position.y
  for (let i = 0; i < 270; i++) {
    flock.update(tick, shot.dragon)
    shot.update(tick)
    assert.ok(camera.position.distanceTo(shot.dragon.position) > 125)
  }
  assert.ok(shot.dragon.position.y < start)
})
