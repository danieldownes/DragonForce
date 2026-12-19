import { Vector3 } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { createContacts } from './collision'
import { createDragons } from './dragons'
import { createReachTerrain } from './reach-terrain'
import { createReachCity } from './reach-city'
import { ReachBoss } from './reach-boss'
import { reachPaths, halfLength } from './reach-paths'

export function createReach(model: GLTF) {
  const terrain = createReachTerrain()
  const city = createReachCity()
  const contacts = createContacts([...terrain.solids, ...city.solids])
  terrain.group.add(city.group)
  return {
    name: 'Aurora Reach',
    island: terrain.group,
    flock: createDragons(model, reachPaths, contacts, new ReachBoss(reachPaths.length)),
    spawn: new Vector3(-halfLength - 190, 152, 0),
    heading: -Math.PI / 2,
    pitch: -0.077,
  }
}
