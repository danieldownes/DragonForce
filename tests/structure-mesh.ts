import { Box3, Triangle, Vector3 } from 'three'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }
import structures from '../assets/city/structures.json' with { type: 'json' }

// Independent static triangle tests for checking the continuous solver.
const offset = new Vector3().fromArray(city.legacy.cityMeshTranslation)
const meshes = structures.map(({ vertices, triangles }) => {
  const points = vertices.map((v) => new Vector3().fromArray(v).add(offset))
  const bounds = new Box3().setFromPoints(points)
  const faces = triangles.map(([a, b, c]) => new Triangle(points[a], points[b], points[c]))
  return { bounds, faces }
})

export function touchesStructure(centre: Vector3, half: number) {
  const box = new Box3(centre.clone(), centre.clone()).expandByScalar(half)
  return meshes.some(({ bounds, faces }) =>
    box.intersectsBox(bounds) && faces.some((face) => box.intersectsTriangle(face)),
  )
}

// The longest deck runs east-west. Its near lip is straight at x = 0.
export const bridge = meshes.reduce((longest, { bounds }) =>
  bounds.max.x - bounds.min.x > longest.max.x - longest.min.x ? bounds : longest,
  meshes[0].bounds,
)
