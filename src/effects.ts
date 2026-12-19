import * as T from 'three'
import { glowTexture, type World } from './world'
import { type Mission } from './mission'
import { FlightAudio } from './audio'
import engine from '../assets/audio/engine.wav?url'
import pulse from '../assets/original/sounds/pulse.wav?url'
import roar from '../assets/original/sounds/dragon_hit_die1.wav?url'
import ricochet from '../assets/original/sounds/bullet_hit.wav?url'
import crash from '../assets/original/sounds/collide.wav?url'
import music from '../assets/original/sounds/starsng.wav?url'
import startup from '../assets/converted/sounds/engine_startup.wav?url'
import navigation from '../assets/original/sounds/R2_2.wav?url'
import jump from '../assets/converted/sounds/e1.wav?url'
import victory from '../assets/converted/sounds/win_game.wav?url'
import defeat from '../assets/original/sounds/lost_game.wav?url'

export function createEffects({ scene, bolt, camera }: World) {
  const forward = new T.Vector3(0, 0, -1)
  // The original cannon mesh is two crossed planes. Give its tail a visible
  // core when looking straight down the barrel in the cockpit.
  const core = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), new T.MeshBasicMaterial({ color: 0xcfffff }))
  core.position.z = -1.2
  bolt.add(core)

  const vertices: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 90; i++) {
    const v = new T.Vector3().randomDirection().multiplyScalar(0.2 + Math.random() * 0.8)
    vertices.push(v.x, v.y, v.z)
    colors.push(1, 0.25 + Math.random() * 0.65, 0.07)
  }
  const spray = new T.BufferGeometry()
  spray.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  spray.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const sparkTexture = glowTexture(true)
  const sparks = Array.from({ length: 8 }, () => {
    const material = new T.PointsMaterial({
      map: sparkTexture,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })
    const cloud = new T.Points(spray, material)
    cloud.visible = false
    scene.add(cloud)
    return { cloud, material, age: 0, big: false }
  })
  let index = 0
  function burst(position: T.Vector3, big: boolean) {
    const spark = sparks[index++ % sparks.length]
    spark.big = big
    spark.age = 0
    spark.cloud.position.copy(position)
    spark.cloud.rotation.y = Math.random() * Math.PI * 2
    spark.cloud.visible = true
  }

  function update(dt: number, mission: Mission) {
    const round = mission.bolt
    bolt.visible =
      mission.inFlight && !mission.result && round.position.distanceToSquared(camera.position) > 25
    if (bolt.visible) {
      bolt.position.copy(round.position)
      bolt.quaternion.setFromUnitVectors(forward, round.direction)
    }
    for (const spark of sparks) {
      if (!spark.cloud.visible) continue
      spark.age += dt
      const u = spark.age / (spark.big ? 0.65 : 0.28)
      spark.cloud.visible = u < 1
      spark.material.size = (spark.big ? 2.2 : 1.1) * Math.max(0, 1 - u)
      spark.cloud.scale.setScalar((1 - (1 - u) ** 3) * (spark.big ? 18 : 6))
      spark.cloud.position.y -= 14 * spark.age * dt
      spark.material.opacity = Math.max(0, 1 - u)
    }
  }
  function clear() {
    for (const spark of sparks) spark.cloud.visible = false
    bolt.visible = false
    audio.clear()
  }
  return { burst, update, clear }
}

const sounds = { engine, pulse, roar, ricochet, crash, music, startup, navigation, jump, victory, defeat }
export const audio = new FlightAudio(sounds)
