import * as T from 'three'
import { districtSpacing, halfLength } from './reach-paths'

const step = 20
const water = 2.5
const { lerp, smoothstep } = T.MathUtils

// A cross-section runs from the river mouth to each cliff. Shared stations at
// every city boundary keep the foundations flat right up to their edges.
function hash(x: number, y = 0) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function noise(x: number, z: number) {
  const i = Math.floor(x)
  const j = Math.floor(z)
  const u = smoothstep(x - i, 0, 1)
  const v = smoothstep(z - j, 0, 1)
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}

function river(x: number) {
  return 23 * Math.sin(x / 141) + 12 * Math.sin(x / 59) + 5 * Math.cos(x / 30)
}

function districtDistance(x: number) {
  return Math.abs(x - districtSpacing * Math.round(x / districtSpacing))
}

function rim(x: number, side: number) {
  // Eroded inlets between districts and narrow, broken promontories.
  const inlet = smoothstep(districtDistance(x), 245, 385) * noise(x / 160, side * 6)
  const spur = 1 - Math.abs(2 * noise(x / 84, side * 15) - 1)
  const edge = 274 + 102 * noise(x / 192, side * 5) + 94 * spur ** 3 + 26 * hash(x, side) - 141 * inlet
  return lerp(edge, 106, smoothstep(Math.abs(x), halfLength - 190, halfLength))
}

function keel(x: number) {
  return (
    -50 -
    (0.32 + 0.68 * smoothstep(halfLength - Math.abs(x), 0, 310)) *
      (62 + 146 * noise(x / 145, 31) + 38 * noise(x / 50, 33) + 22 * hash(x))
  )
}

function upland(x: number, z: number) {
  const across = Math.abs(z)
  const ridge = smoothstep(districtDistance(x), 240, 392)
  const outer = smoothstep(across, 254, 345)
  const slope = Math.max(ridge, outer) * smoothstep(across, 90, 205)
  const fold = 1 - Math.abs(2 * noise((x + z * 0.56) / 133, z / 107) - 1)
  const rock = 34 * noise(x / 68, z / 55) + 20 * hash(x, z)
  return Math.min(108, 20 + slope * (60 * fold + rock - 17))
}

function bank(x: number, side: number) {
  const edge = rim(x, side)
  const half = 13 + 13 * noise(x / 109, 8) + 3 * hash(x, side)
  const shore = side * river(x) + half
  const profile = [
    new T.Vector3(x, water, side * shore),
    new T.Vector3(x, 3.4 + hash(x, side), side * (shore + 3)),
    new T.Vector3(x, 6 + noise(x / 66, side) * 3, side * (shore + 9)),
  ]
  for (const progress of [0.38, 0.74]) {
    profile.push(
      new T.Vector3(
        x,
        lerp(9, 18, progress) + hash(x, side * progress) * 3,
        side * lerp(shore + 9, 96, progress),
      ),
    )
  }
  for (const z of [96, 118, 141, 165, 188, 212, 233, 254]) {
    const p = z === 96 || z === 254 ? z : z + (hash(x, z * side) - 0.5) * 10
    const offset = side * (96 + (p - 96) * Math.min(1, (edge - 96) / 174))
    profile.push(new T.Vector3(x, upland(x, offset), offset))
  }
  const outer = profile[profile.length - 1].z
  for (const p of [0.32, 0.68]) {
    const z = lerp(outer, side * edge, p)
    profile.push(new T.Vector3(x, upland(x, z), z))
  }
  profile.push(new T.Vector3(x, upland(x, side * edge) * 0.7, side * edge))
  return profile
}

// The ends taper away from the last pads. Continue the intermediate sample
// rows as the headlands narrow so adjoining cross-sections always stitch.
function makeRow(x: number) {
  return [...bank(x, -1).reverse(), ...bank(x, 1)]
}

const rows = Array.from({ length: (2 * halfLength) / step + 1 }, (_, i) => makeRow(i * step - halfLength))
const last = rows[0].length - 1
const mid = (last - 1) / 2

// Barycentric interpolation on the same diagonal as the rendered triangles.
function islandHeight(x: number, z: number) {
  if (Math.abs(x) > halfLength) return -Infinity
  const u = (x + halfLength) / step
  const i = Math.min(Math.floor(u), rows.length - 2)
  const f = u - i
  const a = rows[i],
    b = rows[i + 1]
  if (z < lerp(a[0].z, b[0].z, f)) return -Infinity
  for (let j = 0; j < last; j++) {
    const hi = lerp(a[j + 1].z, b[j + 1].z, f)
    if (z > hi) continue
    const cross = lerp(a[j + 1].z, b[j].z, f)
    if (z <= cross) {
      const left = lerp(a[j].z, b[j].z, f)
      return lerp(a[j].y, b[j].y, f) + ((z - left) * (a[j + 1].y - a[j].y)) / (a[j + 1].z - a[j].z)
    }
    return lerp(a[j + 1].y, b[j + 1].y, f) - ((hi - z) * (b[j + 1].y - b[j].y)) / (b[j + 1].z - b[j].z)
  }
  return -Infinity
}

// Irregular mountain chains, interrupted by open passes. Each tuple gives
// the foot position, summit elevation and two radii of the main outcrop.
const ranges = [
  [-2370, -507, 238, 127, 138],
  [-2010, -570, 338, 230, 173],
  [-1690, -538, 472, 253, 188],
  [-1270, -632, 295, 165, 148],
  [-888, -528, 382, 226, 154],
  [-540, -464, 256, 145, 131],
  [-196, -604, 507, 292, 215],
  [168, -523, 279, 171, 150],
  [723, -524, 384, 208, 158],
  [1092, -668, 480, 229, 176],
  [1505, -480, 251, 122, 139],
  [1950, -596, 364, 274, 161],
  [2235, -513, 501, 163, 129],
  [2460, -551, 232, 110, 105],
  [-2330, 580, 372, 179, 157],
  [-1880, 531, 400, 185, 167],
  [-1595, 485, 305, 141, 164],
  [-1156, 576, 465, 271, 182],
  [-821, 482, 202, 170, 142],
  [-443, 613, 338, 207, 151],
  [-103, 685, 452, 215, 160],
  [408, 532, 235, 185, 130],
  [693, 524, 416, 211, 158],
  [1240, 605, 310, 245, 178],
  [1470, 472, 270, 130, 139],
  [1820, 601, 523, 244, 203],
  [2123, 550, 316, 175, 149],
  [2480, 458, 208, 104, 118],
]

function peak(x: number, z: number, y: number, rx: number, rz: number) {
  const n = 7 + Math.floor(hash(x, z) * 4)
  const summit = new T.Vector3(x + (hash(x, 1) - 0.5) * rx * 0.81, y, z + (hash(x, 2) - 0.5) * rz * 0.3)
  const foot = Array.from({ length: n }, (_, i) => {
    const angle = (2 * Math.PI * (i + 0.38 * hash(x, i))) / n
    const r = 0.66 + 0.34 * hash(z, i)
    return new T.Vector3(x + r * rx * Math.cos(angle), 0, z + r * rz * Math.sin(angle))
  })
  const root = new T.Vector3(x, -rz * (0.51 + 0.85 * hash(x, 5)), z)
  return { foot, summit, root, bounds: new T.Box3().setFromPoints(foot) }
}

const peaks = ranges.flatMap(([x, z, y, rx, rz]) => {
  const cluster = [peak(x, z, y, rx, rz)]
  for (const side of [-1, 1]) {
    const h = 0.32 + 0.56 * hash(x, side * 7)
    const w = 0.24 + hash(x, side * 9) * 0.48
    cluster.push(peak(x + side * rx * 0.64, z, h * y, w * rx, rz * 0.74))
  }
  // Detached needle islands beyond the ridgeline.
  for (let i = 0; i < 3; i++) {
    const r = 14 + 38 * hash(x, 30 + i)
    const offset = (hash(x, 93 + i) - 0.5) * rx * 2
    cluster.push(peak(x + offset, z + Math.sign(z) * (rz + 75 + i * 63), 55 + 4 * r, r, r))
  }
  return cluster
})

export function reachHeight(x: number, z: number) {
  let height = islandHeight(x, z)
  // A horizontal section through a summit is a scaled copy of its foot.
  for (const {
    foot,
    summit,
    bounds: { min, max },
  } of peaks) {
    if (x < min.x || x > max.x || z < min.z || z > max.z) continue
    const dx = x - summit.x,
      dz = z - summit.z
    for (let i = 0; i < foot.length; i++) {
      const a = foot[i],
        b = foot[(i + 1) % foot.length]
      const ax = a.x - summit.x,
        az = a.z - summit.z
      const bx = b.x - summit.x,
        bz = b.z - summit.z
      const det = ax * bz - az * bx
      const u = (dx * bz - dz * bx) / det
      const v = (dz * ax - dx * az) / det
      if (u >= 0 && v >= 0 && u + v <= 1) height = Math.max(height, summit.y * (1 - u - v))
    }
  }
  return height
}

// Paint the facets in bands of twilight, reflected neon and glacial ice.
// Vertex colours bake in the two opposing lights, so the crests stay
// luminous even when flying past the dark side of the floating islands.
function mountains(solids: T.Box3[]) {
  const positions: number[] = []
  const colours: number[] = []
  function point(v: T.Vector3, c: T.Color) {
    positions.push(v.x, v.y, v.z)
    colours.push(c.r, c.g, c.b)
  }
  function band(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, lo: T.Color, hi: T.Color) {
    point(a, lo)
    point(b, lo)
    point(c, hi)
    point(c, hi)
    point(b, lo)
    point(d, hi)
  }
  for (const { foot, summit, root } of peaks) {
    const capped = summit.y > 220
    const ice = new T.Color(0x95edff)
    const rose = new T.Color(0xff74cf)
    const night = new T.Color(0x191638)
    const violet = new T.Color(0x6135bb)
    const face = new T.Vector3()
    const line = foot.map((p, i) => p.clone().lerp(summit, 0.54 + 0.36 * hash(root.x, i + 38)))
    const ribs = foot.map((p, i) => p.clone().lerp(summit, 0.1 + 0.35 * hash(root.x, i + 15)))
    const sunset = Math.sin(root.x / 450) * 0.42 + Math.sign(root.z) * 0.25
    for (let i = 0; i < foot.length; i++) {
      const j = (i + 1) % foot.length
      const a = foot[i],
        b = foot[j]
      T.Triangle.getNormal(a, summit, b, face)
      const light = smoothstep(-face.x + 0.25 * face.y, -0.7, 1)
      const shade = 0.44 + 0.61 * hash(root.z, i + 84)
      const base = night
        .clone()
        .lerp(violet, 0.18 * light)
        .multiplyScalar(shade)
      const warm = smoothstep(sunset + light, 0.52, 1.5)
      const sun = new T.Color(0x354fba).lerp(violet, light).lerp(rose, warm * 0.8)
      sun.multiplyScalar(shade * (0.29 + 0.68 * light))
      const frost = ice
        .clone()
        .lerp(rose, warm)
        .multiplyScalar(0.38 + 0.58 * light)
      const c = line[i],
        d = line[j]
      const e = ribs[i],
        f = ribs[j]
      const ridge = base.clone().lerp(sun, hash(root.x, 120 + i) * 0.74)
      band(a, b, e, f, base, ridge)
      // Split the upper slopes into angular facets and thin bright flutes.
      // Each highlight shares its edges with adjacent faces, even up close.
      const notch = c.clone().lerp(d, 0.06 + 0.21 * hash(root.z, i))
      point(e, ridge)
      point(c, light > 0.71 ? frost : violet)
      point(notch, sun)
      point(notch, sun)
      point(d, sun)
      point(f, ridge)
      point(e, base)
      point(f, ridge)
      point(notch, sun.clone().multiplyScalar(0.67))
      point(c, capped ? frost : sun)
      point(d, capped ? frost.clone().multiplyScalar(0.76) : sun)
      point(summit, capped ? new T.Color(0xe9ffff).lerp(ice, 1 - light) : frost)
      const dark = night.clone().multiplyScalar(0.75 * shade)
      const seam = violet
        .clone()
        .lerp(ice, 0.2 * light)
        .multiplyScalar(shade)
      const p = a.clone().lerp(root, 0.13),
        q = b.clone().lerp(root, 0.13)
      band(a, b, p, q, base, dark)
      const r = a.clone().lerp(root, 0.16),
        s = b.clone().lerp(root, 0.16)
      band(p, q, r, s, seam, violet)
      point(r, dark)
      point(s, dark)
      point(root, new T.Color(0x0c142b))
    }
    // Slice both halves of each rock at roughly 40-unit intervals. Sample
    // the actual footprint at the middle of each slab, including any lean.
    for (const tip of [summit, root]) {
      const count = Math.ceil(Math.abs(tip.y) / 40)
      for (let i = 0; i < count; i++) {
        const box = new T.Box3()
        const f = (i + 0.5) / count
        for (const p of foot) box.expandByPoint(p.clone().lerp(tip, f))
        box.min.y = (tip.y * (tip.y < 0 ? i + 1 : i)) / count
        box.max.y = (tip.y * (tip.y < 0 ? i : i + 1)) / count
        solids.push(box)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.name = 'Aurora peaks'
  mesh.castShadow = true
  return mesh
}

// Several rock layers, with a bright seam sandwiched between dark basalt.
const strata = [
  [1.0, 0.1, 0x526577],
  [0.95, 0.17, 0x29394b],
  [0.94, 0.18, 0x9276cf],
  [0.94, 0.21, 0x354257],
  [0.92, 0.35, 0x536178],
  [0.73, 0.53, 0x30364f],
  [0.66, 0.61, 0x5c5782],
  [0.32, 0.83, 0x272e49],
  [0, 1, 0x15192b],
]

function landColour(p: T.Vector3) {
  const { x, y, z } = p
  const patch = 0.63 * noise(x / 110, z / 106) + 0.37 * noise(x / 44, z / 36)
  const c = new T.Color(0x125350).lerp(new T.Color(0x58a774), patch)
  c.lerp(new T.Color(0xbac47a), smoothstep(patch, 0.58, 0.95))
  // Sunforge's dry ochre terraces give way to jade wetland at Glass Gardens.
  c.lerp(new T.Color(0xb78a45), (1 - smoothstep(Math.abs(x + 1040), 175, 490)) * patch)
  c.lerp(new T.Color(0x229988), (1 - smoothstep(Math.abs(x - 1040), 175, 490)) * patch)
  if (y < 6) c.lerp(new T.Color(0xadcdb2), 0.6)
  const stone = new T.Color(0x3c4261).lerp(new T.Color(0x9d94b4), smoothstep(y, 55, 100))
  return c.lerp(stone, smoothstep(y, 30, 63)).multiplyScalar(0.78 + 0.38 * hash(x, z))
}

function landMesh() {
  const positions: number[] = []
  const colours: number[] = []
  const indices: number[] = []
  function point(p: T.Vector3, c: T.Color) {
    positions.push(p.x, p.y, p.z)
    colours.push(c.r, c.g, c.b)
    return positions.length / 3 - 1
  }
  // Connect two ordered cross-sections. The rising sequence is counter-clockwise from above.
  function strip(a: number[], b: number[], surface = false) {
    for (let j = 0; j < a.length - 1; j++) {
      if (surface && j === mid) continue
      indices.push(a[j], a[j + 1], b[j], a[j + 1], b[j + 1], b[j])
    }
  }
  const surface = rows.map((row) => row.map((p) => point(p, landColour(p))))
  for (let i = 1; i < surface.length; i++) strip(surface[i - 1], surface[i], true)
  const walls = rows.map((row, i) => {
    const x = row[0].x
    const lip = [surface[i][0], surface[i][last]]
    return [row[0], row[last]].map((edge, k) => {
      const line = [lip[k]]
      for (const [width, depth, colour] of strata) {
        const p = new T.Vector3(x, lerp(0, keel(x), depth), edge.z * width)
        p.y += depth < 1 ? 3 * hash(x, k) : 0
        const tint = new T.Color(colour).multiplyScalar(0.5 + hash(x, depth * 100 + k) * 0.9)
        line.push(point(p, tint))
      }
      if (i === 0 || i === rows.length - 1) {
        const centre = point(new T.Vector3(x, -15, 0), new T.Color(0x374255))
        for (let j = 1; j < line.length; j++) indices.push(centre, line[j - 1], line[j])
        if (!k)
          for (let j = 1; j < surface[i].length; j++) indices.push(centre, surface[i][j - 1], surface[i][j])
      }
      return line
    })
  })
  for (let i = 1; i < walls.length; i++) {
    strip(walls[i - 1][0], walls[i][0])
    strip(walls[i - 1][1], walls[i][1])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      flatShading: true,
      vertexColors: true,
      roughness: 0.94,
      side: T.DoubleSide,
    }),
  )
  mesh.receiveShadow = mesh.castShadow = true
  return mesh
}

// A single continuous ribbon carries the river over both ends of the island.
function waterway() {
  const positions: number[] = []
  const tex: number[] = []
  const faces: number[] = []
  function ribbon(row: T.Vector3[], drop = 0) {
    const index = positions.length / 3
    for (let k = 0; k < 2; k++) {
      const { x, z } = row[mid + k]
      const arc = Math.sqrt(drop / 200)
      positions.push(x + Math.sign(x) * arc * 18, water - drop, z)
      tex.push((Math.abs(x) + drop) * 0.05, k)
    }
    if (index) faces.push(index - 2, index - 1, index, index - 1, index + 1, index)
  }
  for (let i = 14; i > 0; i--) ribbon(rows[0], i * i)
  for (const row of rows) ribbon(row)
  for (let i = 1; i <= 14; i++) ribbon(rows[rows.length - 1], i * i)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(faces)
  const tide = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { tide },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 channel;
      varying float drop;
      void main(){
        channel=uv;
        drop=max(0.,2.5-position.y)/196.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float tide;
      varying vec2 channel;
      varying float drop;
      void main(){
        float x=channel.x-tide;
        float z=channel.y;
        float d=abs(z*2.-1.);
        float flow=sin(17.*z+3.*sin(x*1.5))+0.6*sin(x*3.5-27.*z);
        float glint=sin(23.*x+flow*3.0);
        float white=smoothstep(.80,1.,d+0.06*flow+0.025*glint);
        float falls=smoothstep(.0,.09,drop);
        float spray=0.5+0.5*sin(92.*z+1.4*sin(x*2.+3.*z));
        vec3 c=mix(vec3(.006,.12,.25),vec3(.01,.67,.74),.32*flow*.4+d*d*.86+.13);
        c+=vec3(.26,.90,1.)*(.9*white+.08*max(0.,glint)+falls*spray*.63);
        float opacity=1.-smoothstep(.15,.87,drop+.12*flow*falls);
        gl_FragColor=vec4(c,opacity);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.onBeforeRender = () => {
    tide.value = performance.now() * 0.00024
  }
  return mesh
}

// Place small clusters on the actual triangle surface. No decorative
// spires grow in the channel or on the city's foundations.
function outcrops() {
  const count = 3400
  const geometry = new T.OctahedronGeometry(1)
  const material = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.62 })
  const crystals = new T.InstancedMesh(geometry, material, count)
  const transform = new T.Object3D()
  let next = 0
  for (let i = 0; i < 560; i++) {
    const x = (hash(i, 7) - 0.5) * 4920
    const sign = hash(i, 8) > 0.5 ? 1 : -1
    const z = sign * lerp(108, rim(x, sign) - 8, hash(i, 9))
    if (districtDistance(x) < 254 && Math.abs(z) < 265) continue
    const mineral = hash(i, 5) > 0.74
    const colour = new T.Color(mineral ? 0x9c77ef : 0x24404a)
    for (let k = 0; k < 6; k++) {
      const px = x + (hash(i, k + 12) - 0.5) * 18
      const pz = z + (hash(i, k + 30) - 0.5) * 13
      const h = reachHeight(px, pz)
      if (!Number.isFinite(h) || h >= 104) continue
      const r = 1 + hash(i, k + 20) * 3.3
      transform.position.set(px, h - 1, pz)
      transform.scale.set(r, Math.min(110 - h, r * (mineral ? 2.8 : 1.25)), r * 0.85)
      transform.rotation.set(0.2, hash(k, i) * Math.PI, (hash(i, k + 51) - 0.5) * 0.8)
      transform.updateMatrix()
      crystals.setMatrixAt(next, transform.matrix)
      crystals.setColorAt(next++, colour.clone().multiplyScalar(0.67 + hash(i, k + 71) * 0.81))
    }
  }
  // Low groups of faceted moss and river stones give a sense of speed
  // close to the water. The centre of the channel remains navigable.
  for (let i = 0; i < 250 && next < count; i++) {
    const row = rows[2 + Math.floor(hash(i, 83) * (rows.length - 4))]
    const sign = hash(i, 89) > 0.5 ? 1 : -1
    const p = row[sign > 0 ? mid + 4 : mid - 3]
    const c = new T.Color(Math.abs(p.x + 1040) < 395 ? 0xaa5d2c : 0x10453b)
    c.lerp(new T.Color(0x71ae63), hash(i, 91) * 0.44)
    for (let k = 0; k < 7 && next < count; k++) {
      const x = p.x + (hash(i, k + 97) - 0.5) * 32
      const z = p.z + (hash(i, k + 107) - 0.5) * 24
      const y = reachHeight(x, z)
      if (y < 5 || y > 19 || Math.abs(z) > 81) continue
      const r = 1.1 + hash(i, k + 117) * 3.8
      transform.position.set(x, y - 0.68, z)
      transform.scale.set(r, Math.min(24 - y, r * (1 + hash(i, k + 127))), r * 0.77)
      transform.rotation.set(0.08, hash(i, k + 137) * Math.PI, 0.07)
      transform.updateMatrix()
      crystals.setMatrixAt(next, transform.matrix)
      crystals.setColorAt(
        next++,
        k === 0 ? new T.Color(0x6a737c) : c.clone().multiplyScalar(0.6 + hash(i, k + 141) * 0.8),
      )
    }
  }
  crystals.count = next
  crystals.receiveShadow = crystals.castShadow = true
  return crystals
}

function terrainSolids() {
  const boxes: T.Box3[] = []
  // Forty-unit strips with separate channel, bank, upland and cliff
  // heights. The lower face also steps inwards with the basalt skirt.
  for (let i = 0; i < rows.length - 2; i += 2) {
    const x = rows[i + 1][0].x
    const bottom = keel(x)
    const row = rows[i + 1]
    // Merge the flat city foundations, but subdivide the mountain ridges.
    // Each list runs from the water's edge outwards on a single bank.
    const bankCuts = districtDistance(x) < 240 ? [0, 3, 5, 12, 14, 15] : [0, 3, 5, 7, 8, 10, 12, 13, 14, 15]
    const cuts = [...bankCuts.map((k) => mid - k).reverse(), ...bankCuts.map((k) => mid + 1 + k)]
    for (let j = 1; j < cuts.length; j++) {
      const l = cuts[j - 1]
      const r = cuts[j]
      let tip = -Infinity,
        sum = 0
      for (let k = i; k <= i + 2; k++) {
        for (let m = l; m <= r; m++) {
          const h = rows[k][m].y
          tip = Math.max(tip, h)
          sum += h
        }
      }
      const top = lerp(sum / (3 * (1 + r - l)), tip, 0.3)
      const z = (row[l].z + row[r].z) * 0.5
      const width = Math.abs(z / row[z < 0 ? 0 : last].z)
      const depth = lerp(1, 0.25, width ** 1.75)
      boxes.push(
        new T.Box3(new T.Vector3(x - step, bottom * depth, row[l].z), new T.Vector3(x + step, top, row[r].z)),
      )
    }
  }
  return boxes
}

export function createReachTerrain() {
  const group = new T.Group()
  group.name = 'Aurora Reach'
  const solids = terrainSolids()
  group.add(landMesh(), waterway(), outcrops(), mountains(solids))
  return { group, solids }
}
