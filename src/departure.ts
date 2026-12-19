import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import stationUrl from '../assets/station/launch.glb?url'
import patrolUrl from '../assets/converted/models/scPatrol.glb?url'
import type { World } from './world'
import { fuelRate } from './mission'
import { jump } from './sequence'

// The original station has an off-centre launch tube. At its 2.5 scale the
// flight deck is at y = -10.97 and runs from z = 20 to z = 150.
const axisX = 3.08
const axisY = -1.7
const deckY = -10.97
const lift = 10 / fuelRate
const launch = 13 / fuelRate
const exterior = 25 / fuelRate
const chase = 40 / fuelRate
const boost = 44 / fuelRate
const ease = T.MathUtils.smootherstep

function navigationLights() {
  // Recessed deck markers, clearance bars and lights on the station rim.
  const lights = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false }), 160)
  const bar = new T.Object3D()
  let count = 0
  const ice = new T.Color(0x99edff)
  const amber = new T.Color(0xffb357)
  const steel = new T.Color(0x21374a)
  function place(x: number, y: number, z: number, w: number, h: number, d: number, color: T.Color) {
    bar.position.set(axisX + x, y, z)
    bar.scale.set(w, h, d)
    bar.updateMatrix()
    lights.setMatrixAt(count, bar.matrix)
    lights.setColorAt(count++, color)
  }
  place(0, 8.92, 93.4, 69, 0.95, 1.05, steel)
  for (const side of [-1, 1]) {
    place(side * 13, deckY, 85, 1.45, 0.15, 129, steel)
    place(side * 13.55, deckY + 0.09, 85, 0.15, 0.04, 129, amber)
    for (let z = 24; z < 150; z += 6) {
      place(side * 12.85, deckY + 0.09, z, 0.48, 0.07, 3.3, ice)
    }
    for (let i = 0; i < 5; i++) {
      place(side * (4 + i * 6.5), 8.41, 93.4, 4.9, 0.22, 1.12, ice)
    }
    place(side * 34, axisY, 94, 0.55, 21, 0.65, amber)
    // Inset directional markings along the centre of the launch lane.
    bar.rotation.y = side * Math.PI / 6
    for (let z = 52; z < 146; z += 12) {
      place(side * 1.3, deckY + 0.025, z, 3, 0.035, 0.4, amber)
    }
    bar.rotation.y = 0
  }
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2
    bar.rotation.z = angle
    place(218 * Math.cos(angle), axisY + 218 * Math.sin(angle), 89, 1.4, 9, 1, i % 4 ? ice : amber)
  }
  lights.count = count
  return lights
}

// A sparse layer of nearby particles gives the final chase shot parallax
// against the sky at infinity. Their positions depend only on sequence time.
function jumpDust() {
  const count = 140
  const positions = new T.BufferAttribute(new Float32Array(6 * count), 3)
  const geometry = new T.BufferGeometry().setAttribute('position', positions)
  const material = new T.LineBasicMaterial({
    color: 0xb8e9ff,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const lines = new T.LineSegments(geometry, material)
  lines.frustumCulled = false
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4
    const r = 24 + ((i * 47.23) % 80)
    const x = axisX + r * Math.cos(angle)
    const y = axisY + 24 + r * Math.sin(angle)
    positions.setXYZ(i * 2, x, y, 0)
    positions.setXYZ(i * 2 + 1, x, y, 0)
  }
  function update(t: number, shipZ: number) {
    lines.visible = t >= chase
    if (!lines.visible) return
    const amount = ease(t, boost, jump)
    material.opacity = ease(t, chase, boost) * 0.32 + amount * 0.4
    for (let i = 0; i < count; i++) {
      const z = shipZ - 40 + T.MathUtils.euclideanModulo(i * 142.163 - shipZ, 230)
      positions.setZ(i * 2, z)
      positions.setZ(i * 2 + 1, z + 2 + amount * 18)
    }
    positions.needsUpdate = true
  }
  return { lines, update }
}

export async function createDeparture(world: World) {
  const loader = new GLTFLoader()
  const [{ scene: station }, { scene: patrol }] = await Promise.all([
    loader.loadAsync(stationUrl),
    loader.loadAsync(patrolUrl),
  ])
  station.scale.setScalar(2.5)
  station.rotation.z = Math.PI
  patrol.scale.setScalar(0.1)
  station.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.material.map.anisotropy = 8
      obj.receiveShadow = true
    }
  })
  const group = new T.Group()
  group.name = 'Station departure'
  const deckLight = new T.PointLight(0x65cfff, 920, 78)
  deckLight.position.set(axisX + 11, 4, 42)
  const gateLight = new T.PointLight(0xffa364, 780, 90)
  gateLight.position.set(axisX - 15, 1, 86)
  const dust = jumpDust()
  group.add(station, patrol, navigationLights(), deckLight, gateLight, dust.lines)

  // Cross the pilot's sightline on launch clearance, then swing round to
  // escort Voyager past the hub during the reverse tracking shot.
  const patrolPath = new T.CatmullRomCurve3([
    new T.Vector3(100, -8, 202),
    new T.Vector3(axisX, 4, 187),
    new T.Vector3(-89, 14, 193),
    new T.Vector3(-160, 44, 240),
    new T.Vector3(-155, 57, 295),
    new T.Vector3(-101, 38, 310),
    new T.Vector3(-57, 25, 273),
    new T.Vector3(8, 15, 255),
    new T.Vector3(90, 35, 235),
    new T.Vector3(180, 60, 170),
    new T.Vector3(250, 70, 145),
  ])
  const { camera, ship } = world
  const target = new T.Vector3()

  function update(seconds: number) {
    const t = T.MathUtils.clamp(seconds, 0, jump)
    patrolPath.getPoint(t / jump, patrol.position)
    patrolPath.getTangent(t / jump, target)
    patrol.lookAt(target.add(patrol.position))
    patrol.rotateZ(-0.35 * Math.cos(t * 0.75))

    const run = T.MathUtils.clamp(t - launch, 0, 4)
    const cruise = Math.max(0, t - exterior)
    const surge = Math.max(0, t - boost)
    const z = 37 + 9.375 * run ** 2 + 75 * cruise + 8.75 * surge ** 2
    const arc = T.MathUtils.clamp(cruise / (chase - exterior), 0, 1)
    const turn = Math.sin(2 * Math.PI * arc)
    const x = axisX - 12 * Math.sin(Math.PI * arc) ** 2
    const y = T.MathUtils.lerp(deckY + 2.9, axisY, ease(t, lift, launch)) + 24 * ease(arc, 0, 1)
    ship.position.set(x, y, z)
    // During the banking climb, pitch and yaw follow the velocity vector.
    const vx = (-12 * Math.PI * turn) / (chase - exterior)
    const vy = (24 * 30 * arc ** 2 * (1 - arc) ** 2) / (chase - exterior)
    ship.rotation.set(Math.atan2(vy, Math.hypot(vx, 75)), Math.PI + Math.atan2(vx, 75), -0.34 * turn, 'YXZ')
    dust.update(t, z)

    camera.up.set(0, 1, 0)
    if (t < lift) {
      camera.position.set(x, y + 1.65, z + 7)
      target.set(x, axisY - 1, 96)
    } else if (t < launch) {
      const p = t - lift
      camera.position.set(x + 18 - 6 * p, -1.5 + 5 * p, z + 21 + p * 6)
      target.set(x, y + 0.4, z + 2.5)
    } else if (t < exterior) {
      const p = ease(t, launch, exterior)
      camera.position.set(x - 6 * (1 - p), y + 7, z - 26 - 5 * p)
      target.set(x, y + 1.1, z + 4)
    } else if (t < chase) {
      const p = ease(arc, 0, 1)
      camera.position.set(x + 9 + 21 * p, y + 6 + 7 * p, z + 49 - 9 * p)
      target.set(x + 4 * p, y + 1, z + 2)
    } else {
      const p = ease(t, chase, jump - 0.4)
      camera.position.set(x + 26 * (1 - p), y + 12 - 5 * p, z - 20 - 13 * p)
      target.set(x, y + 1.5 * p, z + 5 * p)
    }
    if (t >= lift) {
      // Keep both wings in shot on narrow screens. Limit the pullback so
      // the launch camera stays inside the station's rear bulkhead.
      const halfWidth = camera.aspect * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
      const distanceScale = T.MathUtils.clamp(0.695 / halfWidth, 1, 1.65)
      camera.position.sub(target).multiplyScalar(distanceScale).add(target)
    }
    camera.lookAt(target)
  }

  return { group, update }
}
