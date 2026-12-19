import * as THREE from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import flights from '../assets/converted/data/flight-paths.json' with { type: 'json' }
import { islandContacts } from './collision'
import type { ReachBoss } from './reach-boss'

// Keep the original per-segment timing at the equivalent of 60 updates/s.
const legacyHz = 60
const step = flights.legacy.parameterStepPerUpdate
const segmentRate = step * legacyHz
const gravity = -step * 3 * 0.5 * legacyHz ** 2
const rollRate = 7 * segmentRate
const fallLimit = -450 // Below the lowest tip of the island.
const visualScale = flights.legacy.dragonScale * 1.6
const lookAhead = flights.legacy.lookAheadParameters[1]
const originalRoutes = flights.paths.map((path) =>
  path.segments.map((points) => {
    const [a, b, c, d] = points.map((p) => new THREE.Vector3().fromArray(p))
    return new THREE.CubicBezierCurve3(a, b, c, d)
  }),
)
type Route = THREE.CubicBezierCurve3[]
type Fall = { velocity: THREE.Vector3; stopped: boolean }

function snapParameter(t: number) {
  // A sum of frame deltas can land just short of a seam. The archived
  // loops have small gaps, so both frame rates must select the same side.
  const nearest = Math.round(t)
  return Math.abs(t - nearest) < 1e-9 ? nearest : t
}

function sample(route: Route, t: number, out: THREE.Vector3) {
  t = snapParameter(t)
  const index = Math.floor(t)
  return route[(index + route.length) % route.length].getPoint(t - index, out)
}

function makePaths(routes: Route[]) {
  const paths = new THREE.Group()
  paths.name = 'Flight paths'
  paths.visible = false
  const style = { transparent: true, depthWrite: false, toneMapped: false }
  const amber = new THREE.LineDashedMaterial({
    ...style,
    color: 0xffb44b,
    opacity: 0.78,
    dashSize: 4.5,
    gapSize: 3,
  })
  const gold = new THREE.LineBasicMaterial({ ...style, color: 0xffdf92, opacity: 0.95 })
  const up = new THREE.Vector3(0, 1, 0)
  for (const route of routes) {
    const arrows: THREE.Vector3[] = []
    const points = route.flatMap((curve) => curve.getPoints(64))
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), amber)
    paths.add(line.computeLineDistances())
    for (const curve of route) {
      const tip = curve.getPointAt(0.5)
      const tangent = curve.getTangentAt(0.5)
      const side = new THREE.Vector3().crossVectors(up, tangent).normalize()
      const tail = tip.clone().addScaledVector(tangent, -4)
      arrows.push(tail.clone().addScaledVector(side, 1.8), tip, tip, tail.addScaledVector(side, -1.8))
    }
    line.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(arrows), gold))
  }
  return paths
}

// A few wing joints end Anim-1 at different angles from their starting pose.
// Ease those channels into the loop over the last four frames of a private copy.
function wingbeat(source: THREE.AnimationClip) {
  const clip = source.clone()
  for (const track of clip.tracks) {
    if (!(track instanceof THREE.QuaternionKeyframeTrack) || track.times.length < 5) continue
    const end = track.times.length - 1
    const initial = new THREE.Quaternion().fromArray(track.values)
    const pose = new THREE.Quaternion().fromArray(track.values, end * 4)
    if (pose.angleTo(initial) < 0.001) continue
    for (let i = end - 3; i <= end; i++) {
      pose.fromArray(track.values, i * 4)
      pose.slerp(initial, THREE.MathUtils.smoothstep(i, end - 4, end)).toArray(track.values, i * 4)
    }
  }
  return clip
}

export function createDragons(
  gltf: GLTF,
  routes: Route[] = originalRoutes,
  contacts = islandContacts,
  boss?: ReachBoss,
) {
  const group = new THREE.Group()
  group.name = 'Dragons'
  const paths = makePaths(routes)
  const clip = wingbeat(gltf.animations[0])
  const dragons: THREE.Group[] = []
  const mixers = Array.from({ length: routes.length + (boss ? 1 : 0) }, (_, index) => {
    const dragon = new THREE.Group()
    dragon.name = routes === originalRoutes ? flights.paths[index].id : 'patrol-' + (index + 1)
    const model = clone(gltf.scene)
    model.scale.setScalar(visualScale)
    model.position.fromArray(flights.legacy.localOffsetBeforeScale).multiplyScalar(visualScale)
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = child.receiveShadow = true
        // A folded-wing bounding sphere can exclude an outstretched wing.
        child.frustumCulled = false
      }
    })
    dragon.add(model)
    if (boss?.index === index) boss.attach(dragon, group)
    dragons.push(dragon)
    group.add(dragon)
    const mixer = new THREE.AnimationMixer(model)
    mixer.clipAction(clip).play()
    return mixer
  })
  group.add(paths)

  const before = new THREE.Vector3()
  const after = new THREE.Vector3()
  const forward = new THREE.Vector3()
  const delta = new THREE.Vector3()
  const falls = new Map<number, Fall>()
  let elapsed = 0

  function isAlive(i: number) {
    if (boss?.index === i) return boss.active
    return dragons[i] !== undefined && !falls.has(i)
  }

  function velocity(i: number) {
    const fall = falls.get(i)
    if (fall) return fall.velocity.clone()
    if (boss?.index === i) return boss.velocity.clone()
    // Differentiate the current cubic in game units/s. Sampling across
    // a gap in the route would create a spurious lead indicator.
    const t = snapParameter(elapsed * segmentRate)
    const u = t - Math.floor(t)
    const { v0, v1, v2, v3 } = routes[i][Math.floor(t) % routes[i].length]
    return new THREE.Vector3()
      .subVectors(v1, v0)
      .multiplyScalar((1 - u) ** 2)
      .addScaledVector(before.subVectors(v2, v1), 2 * u * (1 - u))
      .addScaledVector(after.subVectors(v3, v2), u ** 2)
      .multiplyScalar(3 * segmentRate)
  }

  function down(i: number) {
    if (boss?.index === i) {
      if (!boss.wound()) return false
      falls.set(i, { velocity: boss.velocity.clone().multiplyScalar(0.6), stopped: false })
      return true
    }
    if (!isAlive(i)) return false
    // ddDragon::CheckIfDie extrapolates one step on the same segment.
    const t = snapParameter(elapsed * segmentRate)
    const u = t - Math.floor(t)
    const curve = routes[i][Math.floor(t) % routes[i].length]
    const momentum = curve
      .getPoint(u + step)
      .sub(curve.getPoint(u, before))
      .multiplyScalar(1.6 * legacyHz)
    falls.set(i, { velocity: momentum, stopped: false })
    paths.children[i].visible = false
    return true
  }

  function advanceFall(dragon: THREE.Group, fall: Fall, dt: number, keepVisible: boolean) {
    // Sweep each short chord of the parabola, even on a long frame.
    while (dt > 0 && !fall.stopped) {
      const h = Math.min(dt, 1 / legacyHz)
      delta.copy(fall.velocity).multiplyScalar(h)
      // ddPysVelocity3 adds gravity before moving. The extra 1/60 term
      // reproduces its tick positions while allowing fractional updates.
      delta.y += 0.5 * gravity * h * (h + 1 / legacyHz)
      const hit = contacts.cityContact(dragon.position, delta, 'fallingDragon')
      dragon.position.addScaledVector(delta, hit ?? 1)
      dragon.rotateZ(rollRate * h * (hit ?? 1))
      fall.velocity.y += gravity * h
      if (!keepVisible && dragon.position.y < fallLimit) dragon.visible = false
      if (hit !== null || !dragon.visible) {
        fall.velocity.set(0, 0, 0)
        fall.stopped = true
      }
      dt -= h
    }
  }

  // Scout the camera's sight lines with the same gravity and collision
  // sweep as the live fall. Never move the actual dragon during preview.
  function previewFall(index: number) {
    const probe = new THREE.Group()
    probe.position.copy(dragons[index].position)
    const fall = { velocity: velocity(index), stopped: false }
    const points = [probe.position.clone()]
    // Five seconds covers the full cry. Playback still determines the cut.
    for (let i = 0; i < 5 * legacyHz && !fall.stopped; i++) {
      advanceFall(probe, fall, 1 / legacyHz, true)
      points.push(probe.position.clone())
    }
    return points
  }

  function update(dt: number, followed?: THREE.Group) {
    elapsed += dt
    const t = elapsed * segmentRate
    for (let i = 0; i < dragons.length; i++) {
      const route = routes[i]
      const dragon = dragons[i]
      const fall = falls.get(i)
      if (fall) {
        advanceFall(dragon, fall, dt, dragon === followed)
        continue
      }
      if (boss?.index === i) {
        if (boss.active) mixers[i].update(dt * 0.73)
        continue
      }
      sample(route, t, dragon.position)
      // Average the two directions, giving the slower part of a hairpin
      // equal weight. The signed turn about +Y fades in a near-vertical dive.
      sample(route, t - lookAhead, before)
        .sub(dragon.position)
        .negate()
        .normalize()
      sample(route, t + lookAhead, after)
        .sub(dragon.position)
        .normalize()
      forward.addVectors(before, after)
      const turn = before.z * after.x - before.x * after.z
      dragon.rotation.set(
        -Math.atan2(forward.y, Math.hypot(forward.x, forward.z)),
        Math.atan2(forward.x, forward.z),
        -0.68 * Math.tanh(3 * turn),
        'YXZ',
      )
      mixers[i].update(dt)
    }
  }

  function reset() {
    elapsed = 0
    falls.clear()
    // The two-second clip contains two wingbeats. Space the four dragons
    // across one beat so their strokes stay distinct even on the first frame.
    mixers.forEach((mixer, i) => {
      dragons[i].visible = true
      if (paths.children[i]) paths.children[i].visible = true
      mixer.setTime(((i + 0.5) * clip.duration) / (2 * mixers.length))
    })
    boss?.reset()
    update(0)
  }

  reset()
  return {
    group,
    dragons,
    update,
    reset,
    isAlive,
    down,
    previewFall,
    boss,
    contacts,
    velocity,
    get remaining() {
      return dragons.length - falls.size - (boss && !boss.active && boss.health > 0 ? 1 : 0)
    },
    setPaths(visible: boolean) {
      paths.visible = visible
    },
  }
}
