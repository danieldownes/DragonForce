import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { flightContact } from './collision'
import type { createDragons } from './dragons'

// Frame the whole wingspan even when the dragon rolls onto its side.
function distance(camera: PerspectiveCamera) {
  const halfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2))
  const halfAngle = Math.atan(halfHeight * Math.min(1, camera.aspect))
  return 12.5 / Math.sin(halfAngle)
}

function chooseView(
  points: Vector3[],
  forward: Vector3,
  centre: Vector3,
  range: number,
  cast: typeof flightContact,
) {
  // Prefer a three-quarter profile with the city behind the dragon.
  const heading = Math.atan2(forward.x, forward.z)
  const side = forward.z * points[0].x - forward.x * points[0].z >= 0 ? 1 : -1
  const offset = new Vector3()
  const best = new Vector3()
  let mostRoom = -1
  // Choose a single clear angle for the whole fall instead of switching
  // sides whenever a tower passes between the camera and its subject.
  for (const elevation of [25, 52, 75, 5, -20, 85]) {
    for (const angle of [65, -65, 110, -110, 35, -35, 145, -145, 0, 180]) {
      const direction = new Vector3().setFromSphericalCoords(
        1,
        MathUtils.degToRad(90 - elevation),
        heading + side * MathUtils.degToRad(angle),
      )
      offset.copy(centre).addScaledVector(direction, range)
      let room = 1
      for (const point of points) {
        const hit = cast(point, offset, 'camera')
        if (hit) room = Math.min(room, hit.fraction)
        if (room <= mostRoom) break
      }
      if (room === 1) return offset
      if (room > mostRoom) {
        best.copy(offset).multiplyScalar(room)
        mostRoom = room
      }
    }
  }
  return best
}

export function createFallCamera(
  camera: PerspectiveCamera,
  flock: Pick<ReturnType<typeof createDragons>, 'dragons' | 'previewFall' | 'contacts'>,
  index: number,
  reducedMotion: boolean,
) {
  const dragon = flock.dragons[index]
  const forward = dragon.getWorldDirection(new Vector3())
  // The pivot sits ahead of the centre of the body. A local Z roll leaves
  // the forward axis unchanged, so the camera can keep the horizon level.
  const scale = dragon.scale.x
  const centre = forward.clone().multiplyScalar(-2.5 * scale)
  const originalDistance = distance(camera) * scale
  const view = chooseView(
    flock.previewFall(index),
    forward,
    centre,
    originalDistance * 1.2,
    flock.contacts.flightContact,
  )
  const focus = new Vector3()
  const offset = new Vector3()
  let elapsed = 0
  return {
    dragon,
    update(dt: number) {
      elapsed += dt
      // Keep a little movement if the body comes to rest on a roof.
      const push = reducedMotion ? 1 : 1 - 0.15 * MathUtils.smoothstep(elapsed, 0, 4.5)
      focus.copy(dragon.position).add(centre)
      offset.copy(view).multiplyScalar((push * distance(camera) * scale) / originalDistance)
      // Also protect against obstructions between samples or after a resize.
      const hit = flock.contacts.flightContact(dragon.position, offset, 'camera')
      camera.position.copy(dragon.position).addScaledVector(offset, hit?.fraction ?? 1)
      camera.lookAt(focus)
    },
  }
}
