import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import tunnelUrl from '../assets/converted/models/hspace.glb?url'
import { type World, glowTexture } from './world'
import { CHASE_DISTANCE, CHASE_HEIGHT } from './flight'
import { createDeparture } from './departure'
import { jump, duration, arrival, credits, sequenceAt } from './sequence'

export function flightFov(aspect: number) {
  return aspect < 1.2 ? Math.min(92, (56 * 1.2) / aspect) : 56
}

function makeJump(tunnel: T.Group) {
  const group = new T.Group()
  tunnel.scale.setScalar(2.5)
  group.add(tunnel)

  // Moving through the textured cylinder alone gives very little parallax
  // near its axis. A field of short three-dimensional streaks marks the speed.
  const points: number[] = []
  for (let i = 0; i < 500; i++) {
    const angle = i * 2.399963
    const r = 19 + Math.random() * 135
    const x = Math.cos(angle) * r,
      y = Math.sin(angle) * r,
      z = Math.random() * 2200 - 2000
    points.push(x, y, z, x, y, z + Math.random() * 30 + 5)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  group.add(
    new T.LineSegments(
      geometry,
      new T.LineBasicMaterial({
        color: 0x9cdeff,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0.8,
      }),
    ),
  )
  const portal = new T.Sprite(
    new T.SpriteMaterial({ map: glowTexture(), blending: T.AdditiveBlending, depthWrite: false }),
  )
  portal.position.z = 50
  portal.scale.setScalar(450)
  group.add(portal)
  return { group, tunnel }
}

export async function createIntro(world: World) {
  const { ship, scene, camera, sky, jets } = world
  const [launch, warp] = await Promise.all([createDeparture(world), new GLTFLoader().loadAsync(tunnelUrl)])
  const vortex = makeJump(warp.scene)
  scene.add(launch.group, vortex.group)
  const cockpit = document.getElementById('cockpit')!
  const caption = document.getElementById('caption')!
  const progress = document.getElementById('progress')!
  const flare = document.getElementById('flare')!
  const cameraOffset = new T.Vector3()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let credit = -1
  let routeTime = 0

  function warpShot(t: number) {
    const u = t / (arrival - jump)
    const z = -1800 + 360 * t
    // Spin the original tunnel around Z at a gentler rate than the
    // frame-dependent Direct3D effect. The ship stays level in the shot.
    vortex.tunnel.rotation.z = reduced ? 0 : t * 1.6
    ship.position.set(0, 0, z)
    ship.rotation.set(0, Math.PI, 0)
    const sweep = reduced ? 0 : Math.sin(Math.PI * u)
    camera.position.set(12 * sweep, 7 + 2 * sweep, z - 38 - 15 * sweep)
    camera.lookAt(0, 0, z + 24)
  }

  function approach(seconds: number) {
    const { spawn, heading, pitch } = world.level
    const t = seconds - arrival
    const u = T.MathUtils.smoothstep(seconds, arrival, duration)
    const distance = (1 - t / (duration - arrival)) ** 2
    const yaw = heading + 0.3 * (1 - u)
    ship.position.copy(spawn)
    if (world.extended) {
      ship.position.x -= 750 * distance
      ship.position.y += 175 * distance
    } else ship.position.multiplyScalar(1 + 1.45 * distance)
    ship.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    const side = Math.min(18, camera.aspect * 22)
    cameraOffset.set((1 - u) * side, CHASE_HEIGHT + (1 - u) * 5, CHASE_DISTANCE + (1 - u) * 20)
    camera.position.copy(ship.position).add(cameraOffset.applyQuaternion(camera.quaternion))
    // Start five seconds before each path's starting point so the dragons
    // reach their mission positions on the handover frame.
    const time = seconds - duration
    world.flock.update(time - routeTime)
    routeTime = time
  }

  function update(seconds: number) {
    const state = sequenceAt(seconds)
    const station = state.scene === 'cockpit' || state.scene === 'launch'
    const city = state.scene === 'arrival'
    world.island.visible = world.flock.group.visible = city
    sky.visible = state.scene !== 'jump'
    launch.group.visible = station
    vortex.group.visible = state.scene === 'jump'
    ship.visible = state.scene !== 'cockpit'
    ship.scale.setScalar(city ? 1 : 2.5)
    cockpit.hidden = state.scene !== 'cockpit'
    const fov = flightFov(camera.aspect)
    camera.fov = T.MathUtils.lerp(fov - 11, fov, T.MathUtils.smoothstep(seconds, arrival, duration))
    camera.updateProjectionMatrix()
    if (station) launch.update(seconds)
    else if (city) approach(seconds)
    else warpShot(seconds - jump)
    sky.position.copy(camera.position)
    jets(state.thrust, seconds)

    if (credit !== state.credit) {
      credit = state.credit
      caption.hidden = credit === -1
      caption.querySelector('strong')!.textContent = credits[credit]?.[0] ?? ''
      caption.querySelector('span')!.textContent = credits[credit]?.[1] ?? ''
    }
    const beat = Math.min(Math.abs(seconds - jump), Math.abs(seconds - arrival))
    flare.style.opacity = String(reduced ? 0 : 0.84 * (1 - T.MathUtils.smoothstep(beat, 0, 0.42)))
    progress.style.transform = 'scaleX(' + seconds / duration + ')'
  }

  function restore() {
    launch.group.visible = vortex.group.visible = false
    world.island.visible = world.flock.group.visible = sky.visible = ship.visible = true
    ship.scale.setScalar(1)
    camera.fov = flightFov(camera.aspect)
    camera.updateProjectionMatrix()
    routeTime = 0
  }
  restore()
  return { update, restore }
}
