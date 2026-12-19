import { Box3, Vector3 } from 'three'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }
import { islandContact } from './mesh-contact'
const extents = city.legacy.actorHalfExtents

function expandedCity(boxes: Box3[], actor: 'player' | 'missile' | 'fallingDragon') {
  const half = new Vector3().fromArray(extents[actor])
  return boxes.map((box) => box.clone().expandByVector(half))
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

// The long level uses local slices so a ground check near one district
// doesn't scan buildings and terrain at the other end of the island.
function sweeper(boxes: Box3[], includeTouch: boolean) {
  if (!boxes.length) return () => null
  const bands = new Map<number, Box3[]>()
  const band = (x: number) => Math.floor(x / 128)
  for (const box of boxes) {
    for (let i = band(box.min.x); i <= band(box.max.x); i++) {
      if (!bands.has(i)) bands.set(i, [])
      bands.get(i)!.push(box)
    }
  }
  return (start: Vector3, delta: Vector3) => {
    const a = band(start.x),
      b = band(start.x + delta.x)
    // Very long sight lines are cheaper to test once against the full list.
    if (Math.abs(b - a) >= bands.size / 2) return firstContact(start, delta, boxes, includeTouch)
    let closest = null
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
      const candidates = bands.get(i)
      if (!candidates) continue
      const hit = firstContact(start, delta, candidates, includeTouch)
      if (hit && (!closest || hit.fraction < closest.fraction)) closest = hit
    }
    return closest
  }
}

export function createContacts(boxes: Box3[], mesh: typeof islandContact) {
  const obstacles = {
    camera: sweeper(
      boxes.map((box) => box.clone().expandByScalar(0.5)),
      false,
    ),
    player: sweeper(expandedCity(boxes, 'player'), false),
    missile: sweeper(expandedCity(boxes, 'missile'), true),
    fallingDragon: sweeper(expandedCity(boxes, 'fallingDragon'), true),
  }
  return {
    flightContact(start: Vector3, delta: Vector3, actor: 'player' | 'camera') {
      const wall = obstacles[actor](start, delta)
      const hit = mesh(start, delta, actor === 'camera' ? 0.5 : extents.player[0], false)
      if (hit && (!wall || hit.fraction < wall.fraction)) return hit
      if (!wall) return null
      const normal = new Vector3()
      normal[wall.axis] = -Math.sign(delta[wall.axis])
      return { fraction: wall.fraction, normal }
    },
    cityContact(start: Vector3, delta: Vector3, actor: 'fallingDragon' | 'missile') {
      const box = obstacles[actor](start, delta)
      const hit = mesh(start, delta, extents[actor][0], true)
      if (hit && (!box || hit.fraction < box.fraction)) return hit.fraction
      return box?.fraction ?? null
    },
  }
}
export const islandContacts = createContacts([], islandContact)
export const { flightContact, cityContact } = islandContacts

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
