import * as T from 'three'
import { districts, districtSpacing } from './reach-paths'

// Districts sit on the two flat banks of the river. X coordinates below
// are local to each district, while collision bounds are in world space.
const districtLights = [0x43deff, 0xff922f, 0x779bff, 0x56ffcc, 0xff75bc]

const porcelain = 0xcaddeb
const silver = 0x879eb9
const alloy = 0x465e7e
const gunmetal = 0x24334b
const obsidian = 0x102035
const ice = 0xa7f5ff
const amber = 0xffb149
const tau = Math.PI * 2
const signs = [-1, 1]

export function createReachCity() {
  const group = new T.Group()
  group.name = 'Aurora Reach • districts'
  const solids: T.Box3[] = []
  const box = new T.BoxGeometry()
  const wall = new T.PlaneGeometry()
  const drum = new T.CylinderGeometry(1, 1, 1, 24)
  const dome = new T.SphereGeometry(1, 24, 10, 0, tau, 0, Math.PI / 2)
  const rib = new T.TorusGeometry(1, 0.016, 5, 32, Math.PI)
  const ring = new T.TorusGeometry(1, 0.025, 6, 48)
  const conduit = new T.TorusGeometry(1, 0.115, 10, 48)
  const metal = new T.MeshPhongMaterial({ specular: 0x52627c, shininess: 32, flatShading: true })
  const lamps = new T.MeshBasicMaterial({
    toneMapped: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetUnits: -1,
  })
  const part = new T.Object3D()
  const tint = new T.Color()
  let seed = 8579
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296

  for (const [i, name] of districts.entries()) {
    const origin = (i - 2) * districtSpacing
    const accent = districtLights[i]
    const district = new T.Group()
    district.name = name
    district.position.x = origin
    group.add(district)

    // Instance the repeated components per district to keep draw calls low
    // and allow all the architecture behind the pilot to be culled.
    type Component = { matrix: T.Matrix4; colour: number }
    const shells = new Map<T.BufferGeometry, Component[]>()
    const lights = new Map<T.BufferGeometry, Component[]>()
    function place(
      geometry: T.BufferGeometry,
      colour: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      lit = false,
      rx = 0,
      ry = 0,
    ) {
      const batch = lit ? lights : shells
      if (!batch.has(geometry)) batch.set(geometry, [])
      part.position.set(x, y, z)
      part.rotation.set(rx, ry, 0)
      part.scale.set(w, h, d)
      part.updateMatrix()
      batch.get(geometry)!.push({ matrix: part.matrix.clone(), colour })
    }
    function solid(x: number, z: number, bottom: number, top: number, w: number, d: number) {
      solids.push(
        new T.Box3(
          new T.Vector3(origin + x - w / 2, bottom, z - d / 2),
          new T.Vector3(origin + x + w / 2, top, z + d / 2),
        ),
      )
    }

    // Two intersecting rectangles follow the round industrial tanks and
    // biomes more closely than a full square at the corners.
    function roundSolid(x: number, z: number, bottom: number, top: number, radius: number) {
      solid(x, z, bottom, top, radius * 2, radius * 1.28)
      solid(x, z, bottom, top, radius * 1.28, radius * 2)
    }
    function block(
      x: number,
      z: number,
      base: number,
      w: number,
      d: number,
      h: number,
      colour: number,
      lit = false,
    ) {
      place(box, colour, x, base + h / 2, z, w, h, d, lit)
    }
    function disk(x: number, z: number, base: number, r: number, h: number, colour: number, lit = false) {
      place(drum, colour, x, base + h / 2, z, r, h, r, lit)
    }
    function hoop(x: number, z: number, y: number, r: number, colour: number) {
      place(ring, colour, x, y, z, r, r, r, true, Math.PI / 2)
    }

    // Glass bays sit between vertical armour fins. Broken window strips
    // suggest occupied floors without repeating a texture on each building.
    function tower(x: number, z: number, w: number, d: number, top: number, base = 21) {
      const height = top - base
      const glass = random() > 0.5 ? 0x1b4261 : 0x152c4b
      const shell = random() < 0.75 ? porcelain : silver
      const trim = random() < 0.75 ? accent : amber
      solid(x, z, base, top, w, d)
      block(x, z, base, w, d, 6, alloy)
      block(x, z, base + 6, w - 3, d - 3, height - 11, glass)
      block(x, z, top - 5, w, d, 4, shell)
      block(x, z, top - 1, w - 4, d - 4, 1, gunmetal)
      block(x, z, top - 7, w - 1, d - 1, 1.2, trim, true)
      for (const a of signs) {
        for (const b of signs) {
          block(x + a * (w / 2 - 2.3), z + b * (d / 2 - 2.3), base + 6, 4.6, 4.6, height - 11, shell)
        }
        // A service spine on the long walls and an illuminated blade.
        block(x, z + a * (d / 2 - 1.5), base + 6, w * 0.17, 3, height - 11, alloy)
        block(x, z + a * (d / 2 - 0.25), base + height * 0.32, 1.1, 0.7, height * 0.54, trim, true)
      }
      for (let y = base + 10; y < top - 9; y += 5.5) {
        for (const side of signs) {
          for (const bay of signs) {
            const colour = random() > 0.84 ? amber : random() > 0.41 ? ice : 0x437cb4
            place(
              wall,
              colour,
              x + side * (w / 2 - 1.35),
              y,
              z + bay * d * 0.18,
              d * 0.28,
              1.15,
              1,
              true,
              0,
              Math.PI / 2,
            )
            place(wall, colour, x + bay * w * 0.218, y, z + side * (d / 2 - 1.35), w * 0.206, 1.15, 1, true)
          }
        }
      }
      // Flush roof condensers and a bank of cooling vanes.
      block(x - w * 0.16, z, top, w * 0.33, d * 0.58, 2.2, silver)
      for (let i = 0; i < 4; i++)
        block(x + w * 0.18, z + d * (i - 1.5) * 0.145, top, w * 0.23, d * 0.09, 1.2, alloy)
      if (height > 65) {
        for (let y = base + 29; y < top - 13; y += 29) {
          block(x, z, y, w - 0.5, d - 0.5, 2.4, silver)
        }
      }
    }

    function beacon(x: number, z: number, top: number) {
      block(x, z, top, 6, 6, 5, alloy)
      block(x, z, top + 5, 2.2, 2.2, 10, porcelain)
      block(x, z, top + 15, 2.3, 2.3, 2, amber, true)
      solid(x, z, top, top + 17, 3, 3)
    }

    function bankWalk(x1: number, x2: number, z: number, base: number) {
      const length = Math.abs(x2 - x1),
        x = (x1 + x2) / 2
      solid(x, z, base, base + 8, length, 11)
      block(x, z, base, length, 11, 2.5, silver)
      block(x, z, base + 2.5, length, 9, 4.5, gunmetal)
      block(x, z, base + 4, length, 9.2, 1.5, accent, true)
      block(x, z, base + 7, length, 11, 1, porcelain)
      for (let p = Math.min(x1, x2) + 9; p < Math.max(x1, x2); p += 12)
        block(p, z, base + 1, 1.8, 10, 6, alloy)
    }

    function skybridge() {
      // The approach is open all the way to the underside at y=166.
      solid(0, 0, 166, 189, 36, 232)
      block(0, 0, 166, 32, 232, 4, alloy)
      block(0, 0, 170, 20, 232, 14, obsidian)
      block(0, 0, 174, 20.5, 232, 4, accent, true)
      block(0, 0, 184, 32, 232, 5, porcelain)
      for (const side of signs) {
        block(side * 16, 0, 167, 1.5, 232, 1.5, ice, true)
        block(side * 16, 0, 185, 1.5, 232, 2, accent, true)
        for (let i = -6; i < 6; i++) {
          place(box, silver, side * 13, 177, (i + 0.5) * 17, 3, 2.5, 23, false, (i % 2 ? -1 : 1) * 0.7)
        }
        for (let i = -4; i <= 4; i++) {
          block(side * 15.5, i * 21, 170, 4, 3, 14, gunmetal)
          block(side * 17, i * 21, 173, 2, 3.1, 8, amber, true)
        }
      }
    }

    function gatehouse(z: number) {
      tower(0, z, 56, 60, 192)
      tower(0, z, 31, 38, 217, 192)
      beacon(0, z, 217)
      // Vertical runway beacons point down towards the flight lane.
      for (const face of signs) {
        block(face * 27.4, z, 35, 1.3, 21, 150, obsidian)
        for (const side of signs) {
          block(face * 28, z + side * 9, 41, 0.5, 1.3, 135, ice, true)
          for (const y of [125, 139, 153]) {
            place(box, accent, face * 28, y, z + side * 3.6, 1, 3, 8.8, true, -side * 0.6)
          }
        }
        block(face * 28, z, 55, 1, 3, 54, accent, true)
      }
    }

    function landingPad(x: number, z: number) {
      roundSolid(x, z, 21, 30, 32)
      disk(x, z, 21, 26, 6, gunmetal)
      disk(x, z, 27, 32, 2, silver)
      disk(x, z, 29, 30, 1, gunmetal)
      hoop(x, z, 30.2, 25, accent)
      for (const s of signs) {
        block(x + s * 12, z, 30.05, 2, 16, 0.25, porcelain)
        block(x, z + s * 12, 30.05, 16, 2, 0.25, porcelain)
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        disk(x + 28 * Math.cos(a), z + 28 * Math.sin(a), 30, 1, 0.8, amber, true)
      }
    }

    function reactor(x: number, z: number, r: number, top: number) {
      roundSolid(x, z, 21, top, r)
      disk(x, z, 21, r, 10, alloy)
      disk(x, z, 31, r * 0.84, top - 36, gunmetal)
      for (let y = 36; y < top - 16; y += 21) {
        disk(x, z, y, r * 0.88, 7, 0xad6445)
        disk(x, z, y + 7, r * 0.9, 3, accent, true)
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8
        place(
          box,
          silver,
          x + r * 0.89 * Math.cos(a),
          top / 2 + 11,
          z + r * 0.89 * Math.sin(a),
          5,
          top - 26,
          6,
          false,
          0,
          -a,
        )
      }
      disk(x, z, top - 10, r, 10, porcelain)
      disk(x, z, top - 2, r * 0.87, 2.3, obsidian)
      hoop(x, z, top + 0.65, r * 0.68, accent)
      disk(x, z, top, r * 0.55, 1, 0x9b5835)
      disk(x, z, top + 1, r * 0.41, 1, amber, true)
    }

    function biome(x: number, z: number, r: number, deck: number) {
      roundSolid(x, z, 21, deck + r * 0.55, r)
      roundSolid(x, z, deck + r * 0.55, deck + r, r * 0.68)
      disk(x, z, 21, r * 0.9, deck - 21, gunmetal)
      for (let y = 26; y < deck - 8; y += 9) disk(x, z, y, r * 0.93, 2, silver)
      disk(x, z, deck - 5, r, 5, porcelain)
      place(dome, 0x179890, x, deck, z, r, r, r)
      hoop(x, z, deck, r, accent)
      hoop(x, z, deck + r * 0.6, r * 0.8, ice)
      for (let i = 0; i < 6; i++) place(rib, silver, x, deck, z, r, r, r, false, 0, (tau * i) / 12)
      disk(x, z, deck + r - 1, r * 0.23, 2.5, porcelain)
      disk(x, z, deck + r + 1.5, r * 0.12, 1.5, accent, true)
    }

    function halo(z: number) {
      // The two annular machines are flyable through their open cores.
      const radius = 60,
        y = 156
      for (const s of signs) tower(0, z + s * 34, 32, 26, 112)
      place(conduit, alloy, 0, y, z, radius, radius, radius, false, 0, Math.PI / 2)
      for (const side of signs) {
        place(ring, accent, side * 6.9, y, z, radius, radius, radius, true, 0, Math.PI / 2)
        place(ring, ice, side * 4, y, z, radius - 6, radius - 6, radius - 6, true, 0, Math.PI / 2)
      }
      const steps = 20
      for (let i = 0; i < steps; i++) {
        const a = (tau * i) / steps
        const c = Math.cos(a),
          s = Math.sin(a)
        const py = y + radius * c,
          pz = z + radius * s
        place(box, porcelain, 0, py, pz, 18, 17, 6, false, a)
        for (const side of signs) place(box, amber, side * 9.1, py, pz, 1, 9, 2, true, a)
        const halfH = 8 * Math.abs(c) + 10 * Math.abs(s)
        const halfD = 8 * Math.abs(s) + 10 * Math.abs(c)
        solid(0, pz, py - halfH, py + halfH, 18, halfD * 2)
      }
    }

    for (const side of signs) {
      // Inset service lanes along both banks. The pads are also collidable.
      const near = side * 128,
        far = side * 212
      solid(0, side * 175, 20, 21, 474, 154)
      block(0, side * 175, 19.8, 474, 154, 1.2, alloy)
      block(0, side * 168, 21, 470, 16, 0.1, gunmetal)
      for (let i = -10; i <= 10; i++) block(i * 22, side * 168, 21.11, 11, 1, 0.1, silver)
      for (const edge of [100, 250]) {
        block(0, side * edge, 21, 470, 2, 0.6, obsidian)
        for (let i = -11; i <= 11; i++) block(i * 20, side * edge, 21.6, 10, 1.6, 0.4, accent, true)
      }
      switch (name) {
        case 'Brightwater Gate':
          landingPad(-193, far)
          landingPad(184, far)
          tower(-186, near, 54, 42, 51)
          tower(-98, near, 43, 48, 96)
          gatehouse(near)
          tower(100, near, 46, 41, 110)
          tower(187, near, 54, 50, 68)
          for (const sign of signs) tower(84 * sign, far, 63, 56, sign === side ? 165 : 126)
          bankWalk(-98, 100, near, 72)
          break
        case 'Sunforge':
          for (const i of [-1, 0, 1]) {
            reactor(i * 116, near, 28, (i === 0 ? 179 : 106) + i * side * 22)
            tower(i * 98, far, 62, 54, 63 + i * side * 15)
          }
          for (const sign of signs) {
            tower(sign * 208, near, 42, 52, 54)
            reactor(sign * 190, far, 33, 84)
          }
          bankWalk(-98, 98, far, 37)
          break
        case 'Meridian':
          for (const i of [-2, -1, 0, 1, 2]) {
            const x = i * 94
            const crown = i === 0 ? 219 : 165 - i * side * 17
            tower(x, near, 58, 50, crown - 51)
            tower(x, near, 40, 38, crown, crown - 51)
            beacon(x, near, crown)
            tower(x, far, 54, 48, 76 + Math.floor(random() * 80))
          }
          bankWalk(-188, 188, near, 53)
          break
        case 'Glass Gardens':
          for (const i of [-2, -1, 0, 1, 2]) {
            const x = i * 96
            if (i % 2 === 0) {
              biome(x, near, 29, i === 0 ? 75 : 35)
              tower(x, far, 48, 52, 105 + i * side * 25)
            } else {
              tower(x, near, 42, 40, 72)
              biome(x, far, 39, 92 + i * side * 25)
            }
          }
          bankWalk(-96, 96, near, 55)
          break
        case 'Halo Citadel':
          halo(side * 175)
          for (const sign of signs) {
            tower(102 * sign, near, 46, 48, 114)
            tower(190 * sign, near, 53, 45, 58)
            tower(100 * sign, far, 40, 38, 192 + 17 * side * sign)
            tower(190 * sign, far, 48, 50, 109)
            bankWalk(102 * sign, 190 * sign, near, 40)
          }
          break
      }
    }
    if (name === 'Brightwater Gate' || name === 'Meridian' || name === 'Halo Citadel') skybridge()

    for (const [batch, material] of [
      [shells, metal],
      [lights, lamps],
    ] as const) {
      for (const [geometry, instances] of batch) {
        const mesh = new T.InstancedMesh(geometry, material, instances.length)
        instances.forEach(({ matrix, colour }, i) => {
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, tint.setHex(colour))
        })
        mesh.castShadow = mesh.receiveShadow = material === metal
        district.add(mesh)
      }
    }
  }
  group.updateMatrixWorld()
  return { group, solids }
}
