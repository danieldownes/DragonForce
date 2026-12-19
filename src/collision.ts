import { Box3, Vector3 } from 'three'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }

// The world-space boxes already account for city placement. Some solids
// extend beyond the old partition bounds, so sweep all of them.
const solids = city.partitions.flatMap((partition) =>
  partition.boxes
    .filter((box) => box.role === 'solid')
    .map((box) => new Box3(new Vector3().fromArray(box.min), new Vector3().fromArray(box.max))),
)
const extents = city.legacy.actorHalfExtents

function expandedCity(actor: 'player' | 'missile' | 'fallingDragon') {
  const half = new Vector3().fromArray(extents[actor])
  return solids.map((box) => box.clone().expandByVector(half))
}

const obstacles = {
  camera: solids.map((box) => box.clone().expandByScalar(0.5)),
  player: expandedCity('player'),
  missile: expandedCity('missile'),
  fallingDragon: expandedCity('fallingDragon'),
}

function expandedDragon(actor: 'player' | 'missile') {
  const half = new Vector3().fromArray(extents.dragon).add(new Vector3().fromArray(extents[actor]))
  return [new Box3(half.clone().negate(), half)]
}

const dragonBoxes = { player: expandedDragon('player'), missile: expandedDragon('missile') }
const axes = ['x', 'y', 'z'] as const
export type Axis = (typeof axes)[number]

// Entry and exit are fractions of the requested motion. A missile or dragon
// touching a face already counts as a hit. A pilot or the chase camera must
// still be able to move along a wall or fly out of a solid after a reset.
function firstContact(start: Vector3, delta: Vector3, boxes: Box3[], includeTouch: boolean) {
  let nearest = 1
  let normalAxis: Axis | undefined
  boxes: for (const box of boxes) {
    let enter = includeTouch ? 0 : -Infinity
    let exit = nearest
    let face: Axis = 'x'
    for (const axis of axes) {
      const d = delta[axis]
      const lo = box.min[axis] - start[axis]
      const hi = box.max[axis] - start[axis]
      if (Math.abs(d) < 1e-12) {
        if (includeTouch ? lo > 0 || hi < 0 : lo >= 0 || hi <= 0) continue boxes
        continue
      }
      const near = (d > 0 ? lo : hi) / d
      if (near > enter) {
        enter = near
        face = axis
      }
      exit = Math.min(exit, (d > 0 ? hi : lo) / d)
      if (enter > exit) continue boxes
    }
    if (enter >= 0) {
      nearest = enter
      normalAxis = face
    }
  }
  return normalAxis ? { fraction: nearest, axis: normalAxis } : null
}

export function flightContact(start: Vector3, delta: Vector3, actor: 'player' | 'camera') {
  return firstContact(start, delta, obstacles[actor], false)
}

/** First contact along start + t * delta, including either endpoint. */
export function cityContact(
  start: Vector3,
  delta: Vector3,
  actor: 'fallingDragon' | 'missile',
): number | null {
  return firstContact(start, delta, obstacles[actor], true)?.fraction ?? null
}

const relativeStart = new Vector3()
const relativeDelta = new Vector3()

/** Sweep in the live dragon's frame so both actors reach the hit at the same time. */
export function dragonContact(
  start: Vector3,
  end: Vector3,
  dragonStart: Vector3,
  dragonEnd: Vector3,
  actor: 'player' | 'missile',
): number | null {
  relativeStart.subVectors(start, dragonStart)
  relativeDelta.subVectors(end, dragonEnd).sub(relativeStart)
  return firstContact(relativeStart, relativeDelta, dragonBoxes[actor], true)?.fraction ?? null
}
