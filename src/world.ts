import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createDragons } from './dragons'
import city from '../assets/converted/data/city-collisions.json' with { type: 'json' }
import islandUrl from '../assets/converted/models/city/the_city.glb?url'
import playerUrl from '../assets/converted/models/sc20.glb?url'
import dragonUrl from '../assets/converted/models/dragon/dragon.glb?url'
import skyUrl from '../assets/converted/models/skybox2.glb?url'
import skyFragment from './sky.frag?raw'

export const spawn = new T.Vector3(318, 176, 393)
export const heading = Math.atan2(spawn.x, spawn.z)
export const pitch = -0.26

// Keep all six legacy star maps, adding a planet at infinity and finer stars.
function skyMaterials(sky: T.Group) {
  sky.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.renderOrder = -100
    o.material = new T.ShaderMaterial({
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { stars: { value: o.material.map } },
      vertexShader: `varying vec2 tex;
        varying vec3 dir;
        void main(){
          tex=uv;
          dir=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: skyFragment,
    })
  })
  sky.scale.setScalar(500)
}

function glowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(0.1, '#ecffff')
  glow.addColorStop(0.24, '#5ae8ffca')
  glow.addColorStop(0.5, '#0980ff60')
  glow.addColorStop(1, '#003cff00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

function thrusters(ship: T.Group) {
  const material = new T.SpriteMaterial({
    map: glowTexture(),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const jets = [-1, 1].map((sign) => {
    const sprite = new T.Sprite(material)
    sprite.position.set(sign * 0.71, -0.23, 3.22)
    ship.add(sprite)
    const plume = new T.Group()
    ship.add(plume)
    plume.position.copy(sprite.position)
    for (let i = 1; i <= 12; i++) {
      const spark = new T.Sprite(material)
      spark.position.z = i / 12
      spark.scale.setScalar(1.15 * (1 - i / 13))
      plume.add(spark)
    }
    return { sprite, plume }
  })
  return (speed: number, time: number) => {
    for (const { sprite, plume } of jets) {
      sprite.scale.setScalar(1.85 + speed * 0.014 + 0.05 * Math.sin(time * 31))
      plume.visible = speed > 0.2
      plume.scale.z = 0.6 + speed * 0.048
    }
  }
}

function lights(scene: T.Scene) {
  scene.add(new T.HemisphereLight(0xdceeff, 0x8d96e3, 1.65))
  const sun = new T.DirectionalLight(0xffeed6, 2.55)
  sun.position.set(510, 680, -150)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -400, right: 400, top: 400, bottom: -400, near: 30, far: 1600 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.38
  sun.shadow.bias = -0.00018
  const rim = new T.DirectionalLight(0x82caff, 1.3)
  rim.position.set(-380, 200, 240)
  scene.add(sun, rim)
}

export async function createWorld() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(56, 1, 0.2, 10000)
  const loader = new GLTFLoader()
  const [island, player, dragon, sky] = await Promise.all(
    [islandUrl, playerUrl, dragonUrl, skyUrl].map((url) => loader.loadAsync(url)),
  )
  const flock = createDragons(dragon)
  const ship = new T.Group()
  player.scene.scale.setScalar(0.04)
  player.scene.rotation.y = Math.PI
  ship.add(player.scene)
  const jets = thrusters(ship)
  island.scene.position.fromArray(city.legacy.cityMeshTranslation)
  for (const model of [island.scene, player.scene, dragon.scene]) {
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      o.receiveShadow = o.castShadow = true
      if (o.material.map) o.material.map.anisotropy = 8
    })
  }
  island.scene.updateMatrixWorld()
  skyMaterials(sky.scene)
  lights(scene)
  scene.add(sky.scene, island.scene, ship, flock.group)
  return { scene, camera, ship, flock, island: island.scene, jets, sky: sky.scene }
}

export type World = Awaited<ReturnType<typeof createWorld>>
