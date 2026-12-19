import * as T from 'three'

// The two GLBs have the same bind pose. The 2004 mesh combines the talons
// and the sails, which Draconian splits into separate materials.
function bossSurface(source: T.MeshStandardMaterial) {
  const material = source.clone()
  if (source.name === 'Eyes') {
    material.emissiveIntensity = 3
    return material
  }
  material.metalness = 0.28
  material.roughness = 0.39
  const sails = source.name === 'Wing membranes' || source.name.endsWith('Sub2')
  const head = source.name === 'Horns and jaw' || source.name.endsWith('Sub1')
  const part = sails ? 'BOSS_SAIL' : head ? 'BOSS_HEAD' : 'BOSS_SCALES'
  material.defines = { ...material.defines, [part]: 1 }
  material.onBeforeCompile = (shader) => {
    // Use rest coordinates so the molten veins flex with the skin. Keep the
    // original colour map's contrast, normal map and sculpted scale relief.
    const varying = 'varying vec3 vRest;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvRest = vec3(abs(position.x), position.yz);',
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float lightness = sqrt(dot(diffuseColor.rgb, vec3(0.32, 0.53, 0.15)));
      float shine = smoothstep(0.08, 0.74, lightness);
      vec3 scaleColor = mix(vec3(0.012, 0.004, 0.034), vec3(0.35, 0.105, 0.72), shine);
      diffuseColor.rgb = scaleColor * (0.62 + 0.38 * shine);
      totalEmissiveRadiance += scaleColor * 0.12;
      #ifdef BOSS_HEAD
      if (vRest.y > 21.0 || vRest.x > 10.0) {
        float tip = smoothstep(19.0, 42.0, max(vRest.y, vRest.x * 1.3));
        diffuseColor.rgb = mix(scaleColor, vec3(1.0, 0.45, 0.075), tip) * (0.5 + shine);
        totalEmissiveRadiance += vec3(1.0, 0.25, 0.018) * tip * tip;
      }
      #elif defined(BOSS_SAIL)
      if (vRest.y > -20.0) {
        vec2 p = vRest.xz;
        float bend = 0.82 * sin(0.19*p.y + 0.048*p.x) + 0.24*sin(0.64*p.y + 0.2*p.x);
        float ribs = abs(sin(0.16*p.x + 0.064*p.y + bend + 0.7*lightness));
        float edge = smoothstep(25.0, 83.0, -p.y + 9.0*bend);
        float veins = 1.0 - smoothstep(0.0, 0.15 + 0.3*edge, ribs);
        float heat = clamp(edge + veins * 0.63 + 0.34*shine, 0.0, 1.0);
        vec3 fire = mix(vec3(0.12, 0.008, 0.26), vec3(1.0, 0.048, 0.006), heat);
        fire += vec3(1.0, 0.56, 0.06) * veins * heat;
        diffuseColor.rgb = fire * (0.3 + lightness);
        totalEmissiveRadiance += fire * (0.18 + 0.38*heat);
      }
      #else
      // Chevron bands on the leading wing bones are visible even head-on.
      if (vRest.x > 25.0 && vRest.y > -4.0) {
        float stripe = abs(sin((vRest.x - abs(vRest.z + 24.0)*0.65)*0.15));
        float gilt = 1.0 - smoothstep(0.1, 0.32, stripe);
        gilt = max(gilt, smoothstep(143.0, 184.0, vRest.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.27, 0.05)*(0.3+shine), gilt);
        totalEmissiveRadiance += vec3(0.74, 0.17, 0.018)*gilt;
      }
      #endif`,
      )
  }
  return material
}

// Batch all the curved crown blades, dorsal spines and wing hooks into a
// single skinned mesh. Each blade stays rigid relative to its own joint.
function regalia(model: T.SkinnedMesh) {
  const positions: number[] = [],
    colors: number[] = [],
    joints: number[] = [],
    weights: number[] = [],
    faces: number[] = []
  const sides = 8,
    rings = 16
  const dark = new T.Color(0x3e165e),
    gold = new T.Color(0xff931e),
    ivory = new T.Color(0xfff1ad)
  function blade(bone: string, width: number, ...path: [number, number, number][]) {
    const index = model.skeleton.bones.findIndex((b) => b.name === bone)
    if (index === -1) return
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    const frames = curve.computeFrenetFrames(rings, false)
    const points = curve.getSpacedPoints(rings)
    const first = positions.length / 3
    for (let i = 0; i <= rings; i++) {
      const t = i / rings
      const band = i === 3 || i === 5
      const radius = width * (band ? 1.09 : 1) * (1 - t) ** 0.82
      const color = dark
        .clone()
        .lerp(gold, band ? 1 : t * t)
        .lerp(ivory, t ** 6)
      for (let j = 0; j < sides; j++) {
        const angle = (j * Math.PI * 2) / sides
        const point = points[i]
          .clone()
          .addScaledVector(frames.normals[i], radius * Math.cos(angle))
          .addScaledVector(frames.binormals[i], radius * Math.sin(angle))
        positions.push(...point.toArray())
        colors.push(...color.toArray())
        joints.push(index, 0, 0, 0)
        weights.push(1, 0, 0, 0)
        if (i === rings) continue
        const a = first + i * sides + j,
          b = first + i * sides + ((j + 1) % sides)
        faces.push(a, b, a + sides, b, b + sides, a + sides)
      }
    }
  }

  const head = 'Bone-head'
  blade(head, 5, [0, 18, 19], [0, 30, 13], [0, 43, -5], [0, 55, -10])
  for (const s of [-1, 1]) {
    blade(head, 5.3, [4 * s, 18, 17], [13 * s, 27, 9], [28 * s, 35, -3], [33 * s, 51, -6])
    blade(head, 3.6, [4 * s, 12, 17], [17 * s, 14, 8], [32 * s, 24, -3])
    blade(s < 0 ? 'Bone12' : 'Bone24', 4.4, [81 * s, 38, -22], [85 * s, 49, -18], [99 * s, 59, -29])
    blade('Bone-tail6', 2.3, [0, -36, -227], [6 * s, -32, -235], [10 * s, -21, -247])
  }
  for (const [bone, y, z, height] of [
    ['neck2', 14, -8, 22],
    ['neck1', 13, -23, 21],
    ['neck1', 9, -38, 18],
    ['chest', 1, -52, 16],
    ['chest', -8, -66, 14],
    ['pelvis', -12, -81, 12],
    ['tail1', -14, -96, 11],
    ['tail2', -19, -110, 10],
    ['tail2', -25, -124, 9],
    ['tail3', -32, -138, 8],
    ['tail3', -37, -152, 7],
    ['tail4', -40, -166, 6],
  ] as const) {
    blade(
      'Bone-' + bone,
      height * 0.27,
      [0, y, z],
      [0, y + height * 0.72, z - height * 0.4],
      [0, y + height, z - height],
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const crown = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.3, flatShading: true }),
  )
  crown.name = 'Sunfire crown'
  crown.frustumCulled = false
  crown.castShadow = true
  crown.bind(model.skeleton, model.bindMatrix)
  model.parent!.add(crown)
}

function haloMaterial() {
  const size = 64
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot((i % size) - 31.5, Math.floor(i / size) - 31.5) / 32
    data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 2)], i * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.SpriteMaterial({
    map,
    color: 0xff5c09,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}

export function createBossArt(dragon: T.Group) {
  const meshes: T.SkinnedMesh[] = []
  dragon.traverse((child) => {
    if (child instanceof T.SkinnedMesh && child.material instanceof T.MeshStandardMaterial) {
      child.material = bossSurface(child.material)
      meshes.push(child)
    }
  })
  const model = meshes[0]
  if (!model) return
  regalia(model)
  const skull = model.skeleton.bones.findIndex((b) => b.name === 'Bone-head')
  if (skull < 0) return
  const detail = new T.Group()
  detail.applyMatrix4(model.skeleton.boneInverses[skull])
  model.skeleton.bones[skull].add(detail)
  const aura = haloMaterial()
  const ember = new T.MeshBasicMaterial({ color: 0xffec7a })
  const sphere = new T.SphereGeometry(1, 12, 8)
  for (const s of [-1, 1]) {
    const eye = new T.Mesh(sphere, ember)
    eye.position.set(0.245 + s * 3.1, 15.25, 30.5)
    eye.scale.set(1.88, 0.92, 2.25)
    eye.rotation.x = 0.24
    eye.rotation.z = s * 0.31
    const glow = new T.Sprite(aura)
    glow.position.set(0.245 + s * 4.4, 15.25, 32)
    glow.scale.setScalar(16)
    detail.add(eye, glow)
  }
  const muzzle = new T.Object3D()
  muzzle.name = 'Boss muzzle'
  muzzle.position.set(0, 6, 40)
  const breath = new T.Sprite(aura)
  breath.position.set(0, 5, 33)
  breath.scale.setScalar(23)
  detail.add(muzzle, breath)
}

// The leading hemisphere matches the six-unit hit radius. Stretch the rear
// hemisphere into a turbulent wake with heat flowing back from the nose.
function flameMaterial() {
  return new T.ShaderMaterial({
    uniforms: { seconds: { value: 0 } },
    vertexShader: `
      uniform float seconds;
      varying float heat;
      void main(){
        float t = seconds*9.0;
        float tail = max(0.0,-position.z);
        float phase = t + position.z*12.0;
        float swirl = sin(phase + position.x*7.0) * cos(phase*0.7 + position.y*9.0);
        float eddy = sin(2.0*phase + position.y*14.0) * cos(phase + position.x*12.0);
        float plume = 0.65*swirl + 0.35*eddy;
        vec3 p = position * 6.0;
        p.xy *= 1.0 + plume*(0.12 + 0.52*tail);
        p.xy += vec2(cos(phase),sin(phase*0.8))*tail*2.0;
        p.z -= tail*(22.0+6.0*plume);
        vec4 view = modelViewMatrix * vec4(p,1.0);
        float center = max(0.0,dot(normalMatrix*normal,normalize(-view.xyz)));
        heat = (0.26+0.91*center)*(1.0-tail) + 0.4*plume;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying float heat;
      void main(){
        vec3 flame = mix(vec3(0.77,0.013,0.004),vec3(1.0,0.19,0.006),smoothstep(0.01,0.48,heat));
        flame = mix(flame,vec3(1.0,0.84,0.075),smoothstep(0.44,0.83,heat));
        flame = mix(flame,vec3(1.0,1.0,0.86),smoothstep(0.8,1.12,heat));
        gl_FragColor = vec4(flame,1.0);
        #include <colorspace_fragment>
      }`,
  })
}

type Projectile = { position: T.Vector3; velocity: T.Vector3 }

export function createFireballs() {
  const group = new T.Group()
  group.name = 'Dragon fire'
  const forward = new T.Vector3(0, 0, 1)
  const direction = new T.Vector3()
  const transform = new T.Object3D()
  const shell = new T.SphereGeometry(1, 40, 32).rotateX(Math.PI / 2)
  const fire = flameMaterial()
  const halo = haloMaterial()
  const spark = new T.OctahedronGeometry(1)
  const sparks = new T.MeshBasicMaterial({ color: 0xffb327 })
  const pool = Array.from({ length: 8 }, () => {
    const root = new T.Group()
    root.visible = false
    const glow = new T.Sprite(halo)
    const ball = new T.Mesh(shell, fire)
    // The wake extends beyond the unit sphere used by the vertex shader.
    ball.frustumCulled = false
    const trail = new T.InstancedMesh(spark, sparks, 20)
    trail.frustumCulled = false
    trail.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(ball, glow, trail)
    group.add(root)
    return { root, glow, trail }
  })
  function update(time: number, balls: readonly Projectile[]) {
    fire.uniforms.seconds.value = time
    pool.forEach(({ root, glow, trail }, i) => {
      const projectile = balls[i]
      root.visible = !!projectile
      if (!projectile) return
      root.position.copy(projectile.position)
      root.quaternion.setFromUnitVectors(forward, direction.copy(projectile.velocity).normalize())
      glow.scale.setScalar(42 + 4 * Math.sin(29 * time + i))
      for (let n = 0; n < trail.count; n++) {
        const age = (time * 2.3 + n * 0.618 + i * 0.27) % 1
        const angle = n * 2.4 + age * 1.8 + i
        const radius = 5 + age * (4 + Math.sin(n * 7) * 3)
        const width = 0.46 * (1 - age)
        transform.position.set(radius * Math.sin(angle), radius * Math.cos(angle), -age * 37)
        transform.scale.set(width, width, width * 5)
        transform.updateMatrix()
        trail.setMatrixAt(n, transform.matrix)
      }
      trail.instanceMatrix.needsUpdate = true
    })
  }
  return { group, update }
}
