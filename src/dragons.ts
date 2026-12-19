import * as THREE from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import flights from '../assets/converted/data/flight-paths.json' with { type: 'json' }

// Keep the original per-segment timing at the equivalent of 60 updates/s.
const segmentRate = flights.legacy.parameterStepPerUpdate * 60
const visualScale = flights.legacy.dragonScale * 1.6
const lookAhead = flights.legacy.lookAheadParameters[1]
const routes = flights.paths.map((path) =>
  path.segments.map((points) => {
    const [a, b, c, d] = points.map((p) => new THREE.Vector3().fromArray(p))
    return new THREE.CubicBezierCurve3(a, b, c, d)
  }),
)
type Route = THREE.CubicBezierCurve3[]

function sample(route: Route, t: number, out: THREE.Vector3) {
  // A sum of frame deltas can land just short of a seam. The archived
  // loops have small gaps, so both frame rates must select the same side.
  const nearest = Math.round(t)
  if (Math.abs(t - nearest) < 1e-9) t = nearest
  const index = Math.floor(t)
  return route[(index + route.length) % route.length].getPoint(t - index, out)
}

function makePaths() {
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
  const arrows: THREE.Vector3[] = []
  const up = new THREE.Vector3(0, 1, 0)
  for (const route of routes) {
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
  }
  paths.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(arrows), gold))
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

export function createDragons(gltf: GLTF) {
  const group = new THREE.Group()
  group.name = 'Dragons'
  const paths = makePaths()
  const clip = wingbeat(gltf.animations[0])
  const dragons: THREE.Group[] = []
  const mixers = routes.map((_, index) => {
    const dragon = new THREE.Group()
    dragon.name = flights.paths[index].id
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
  let elapsed = 0

  function update(dt: number) {
    elapsed += dt
    const t = elapsed * segmentRate
    for (let i = 0; i < dragons.length; i++) {
      const route = routes[i]
      const dragon = dragons[i]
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
    // The two-second clip contains two wingbeats. Space the four dragons
    // across one beat so their strokes stay distinct even on the first frame.
    mixers.forEach((mixer, i) => mixer.setTime(((i + 0.5) * clip.duration) / (2 * mixers.length)))
    update(0)
  }

  reset()
  return {
    group,
    dragons,
    update,
    reset,
    setPaths(visible: boolean) {
      paths.visible = visible
    },
  }
}
