import { Box3, Matrix4, Ray, Vector3, type InstancedMesh } from 'three'
import terrain from '../assets/city/terrain.json' with { type: 'json' }
import structures from '../assets/city/structures.json' with { type: 'json' }
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }

const offset = new Vector3().fromArray(city.legacy.cityMeshTranslation)
const basis = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]

// For a translating box and a stationary triangle the separating axes are
// constant. Cache the projections once, then intersect time intervals per sweep.
function facet(a: Vector3, b: Vector3, c: Vector3) {
  const edges = [b.clone().sub(a), c.clone().sub(b), a.clone().sub(c)]
  const normal = new Vector3().crossVectors(edges[0], edges[1]).normalize()
  const axes = [normal, ...basis]
  for (const edge of edges) {
    for (const direction of basis) {
      const cross = new Vector3().crossVectors(edge, direction)
      if (cross.lengthSq() > 1e-16) axes.push(cross.normalize())
    }
  }
  const planes = axes.map((axis) => {
    const x = a.dot(axis)
    const y = b.dot(axis)
    const z = c.dot(axis)
    return {
      axis,
      min: Math.min(x, y, z),
      max: Math.max(x, y, z),
      span: Math.abs(axis.x) + Math.abs(axis.y) + Math.abs(axis.z),
    }
  })
  return { a, b, c, normal, planes, bounds: new Box3().setFromPoints([a, b, c]) }
}

type Facet = ReturnType<typeof facet>
type Tree<T> = { bounds: Box3 } & ({ items: T[] } | { left: Tree<T>; right: Tree<T> })
type Branch = Tree<Facet>
type Surface = { bounds: Box3; triangles: () => Branch }
type Hit = { fraction: number; normal: Vector3 }

function partition<T extends { bounds: Box3 }>(items: T[]): Tree<T> {
  const bounds = new Box3()
  for (const item of items) bounds.union(item.bounds)
  if (items.length <= 8) return { bounds, items }
  const size = bounds.getSize(new Vector3())
  const axis = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z'
  const centre = (item: T) => (item.bounds.min[axis] + item.bounds.max[axis]) / 2
  items.sort((a, b) => centre(a) - centre(b))
  const mid = items.length >> 1
  return { bounds, left: partition(items.slice(0, mid)), right: partition(items.slice(mid)) }
}

// Index object bounds immediately, then cache the triangle tree of each
// structure as it comes into range. Most distant districts stay untouched.
function surface(bounds: Box3, build: () => Facet[]): Surface {
  let tree: Branch | undefined
  return { bounds, triangles: () => (tree ??= partition(build())) }
}

function build(mesh: typeof terrain) {
  const vertices = mesh.vertices.map((p) => new Vector3().fromArray(p.map(Math.fround)).add(offset))
  return surface(new Box3().setFromPoints(vertices), () =>
    mesh.triangles.map(([a, b, c]) => facet(vertices[a], vertices[b], vertices[c])),
  )
}

export function instanceContact(batches: InstancedMesh[]) {
  const surfaces: Surface[] = []
  for (const batch of batches) {
    const geometry = batch.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const position = geometry.getAttribute('position')
    const index = geometry.getIndex()
    for (let i = 0; i < batch.count; i++) {
      const matrix = new Matrix4()
      batch.getMatrixAt(i, matrix)
      matrix.premultiply(batch.matrixWorld)
      const bounds = geometry.boundingBox!.clone().applyMatrix4(matrix)
      const buildFaces = () => {
        const vertices = Array.from({ length: position.count }, (_, j) =>
          new Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix),
        )
        const at = (j: number) => vertices[index ? index.getX(j) : j]
        const faces = []
        for (let j = 0; j < (index?.count ?? position.count); j += 3) {
          faces.push(facet(at(j), at(j + 1), at(j + 2)))
        }
        return faces
      }
      surfaces.push(surface(bounds, buildFaces))
    }
  }
  return sweep(partition(surfaces))
}

const ground = build(terrain)
// Prepare the largest mesh during loading, before the first low pass.
ground.triangles()
export const islandContact = sweep(partition([ground, ...structures.map(build)]))
const vertical = new Ray(new Vector3(), basis[1])
const point = new Vector3()

// A missile can spawn wholly inside the closed mesh. The first crossing
// straight up is an exit exactly when the starting point is inside.
function insideGround(root: Branch, start: Vector3) {
  vertical.origin.copy(start)
  let height = Infinity
  let exiting = false
  function visit(node: Branch) {
    const { min, max } = node.bounds
    if (min.y > height || max.y < start.y) return
    if (start.x < min.x || start.x > max.x || start.z < min.z || start.z > max.z) return
    if ('items' in node) {
      for (const { a, b, c, normal } of node.items) {
        if (vertical.intersectTriangle(a, b, c, false, point) && point.y < height) {
          height = point.y
          exiting = normal.y > 0
        }
      }
    } else {
      visit(node.left)
      visit(node.right)
    }
  }
  visit(root)
  return exiting
}

// Some original buildings have open bases and the bridges have open ends.
// Check both directions across the short horizontal axis of each shell.
// Odd crossings on both sides distinguish a solid from a through-passage.
const across = new Ray()
function insideStructure(root: Branch, start: Vector3) {
  const { min, max } = root.bounds
  const axis = max.x - min.x < max.z - min.z ? 0 : 2
  across.origin.copy(start)
  across.direction.copy(basis[axis])
  // Keep rays off the shared diagonals of quads and horizontal seams.
  across.direction.y = 1.73e-7
  across.direction.setComponent(2 - axis, 2.31e-7).normalize()
  function odd(node: Branch): boolean {
    if (!across.intersectsBox(node.bounds)) return false
    if ('items' in node) {
      let count = 0
      for (const { a, b, c } of node.items) {
        if (across.intersectTriangle(a, b, c, false, point)) count++
      }
      return count % 2 === 1
    }
    return odd(node.left) !== odd(node.right)
  }
  if (!odd(root)) return false
  across.direction.negate()
  return odd(root)
}

const travel = new Box3()
const end = new Vector3()

function sweep(tree: Tree<Surface>) {
  return (start: Vector3, delta: Vector3, half: number, includeTouch: boolean) =>
    contact(tree, start, delta, half, includeTouch)
}

/** Continuous box sweep against the terrain, buildings and bridges. */
function contact(
  tree: Tree<Surface>,
  start: Vector3,
  delta: Vector3,
  half: number,
  includeTouch: boolean,
): Hit | null {
  end.addVectors(start, delta)
  travel.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(half)

  let nearest = 1
  let direction: Vector3 | undefined
  function check(face: Facet) {
    if (!face.bounds.intersectsBox(travel)) return
    let enter = includeTouch ? 0 : -Infinity
    let exit = nearest
    let contact = face.normal
    for (const { axis, min, max, span } of face.planes) {
      const speed = axis.dot(delta)
      const centre = axis.dot(start)
      const lo = min - half * span - centre
      const hi = max + half * span - centre
      if (Math.abs(speed) < 1e-12) {
        if (includeTouch ? lo > 0 || hi < 0 : lo >= 0 || hi <= 0) return
        continue
      }
      const near = (speed > 0 ? lo : hi) / speed
      if (near > enter) {
        enter = near
        contact = axis
      }
      exit = Math.min(exit, (speed > 0 ? hi : lo) / speed)
      // Projections onto nearly parallel edges can differ by a few ulps
      // at an exact endpoint contact.
      if (enter > exit + 1e-12) return
    }
    // A repeated sweep from the previous contact may start a few ulps
    // inside the plane. Allow departure while blocking inward motion.
    if (enter >= -1e-10 && (includeTouch || exit > 0)) {
      nearest = Math.min(nearest, Math.max(0, enter))
      direction = contact
    }
  }
  function visit(node: Branch) {
    if (!node.bounds.intersectsBox(travel)) return
    if ('items' in node) {
      for (const face of node.items) check(face)
    } else {
      visit(node.left)
      visit(node.right)
    }
  }
  function candidates(node: Tree<Surface>) {
    if (!node.bounds.intersectsBox(travel)) return
    if (!('items' in node)) {
      candidates(node.left)
      candidates(node.right)
      return
    }
    for (const object of node.items) {
      if (!travel.intersectsBox(object.bounds)) continue
      const root = object.triangles()
      const inside = object === ground ? insideGround : insideStructure
      if (root.bounds.containsPoint(start) && inside(root, start)) {
        if (includeTouch) {
          nearest = 0
          direction = basis[1]
        }
        continue // Allow a pilot or camera to exit its starting solid.
      }
      visit(root)
    }
  }
  candidates(tree)
  if (!direction) return null
  const normal = direction.clone()
  if (normal.dot(delta) > 0) normal.negate()
  return { fraction: nearest, normal }
}
