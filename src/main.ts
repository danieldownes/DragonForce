import './style.css'
import './menu.css'
import './screens.css'
import { createIntro, flightFov } from './intro'
import { createFallCamera } from './fall-camera'
import { duration, credits } from './sequence'
import { createRecords, finishTime } from './records'
import * as T from 'three'
import { createWorld, type World } from './world'
import { Mission, timeLeft, type Result } from './mission'
import { districts, districtSpacing, reachPaths } from './reach-paths'
import { Flight } from './flight'
import { ReachFlight } from './reach-flight'
import { createHud } from './hud'
import { createEffects, audio } from './effects'
import { createBindings } from './bindings'

const element = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
const canvas = element<HTMLCanvasElement>('view')
const controls = element<HTMLDialogElement>('controls')
const bindings = createBindings(controls)
const startButton = element<HTMLButtonElement>('fly')
const status = element('status')
const hint = element('notice')
const sensitivity = element<HTMLInputElement>('sensitivity')
const invert = element<HTMLInputElement>('invert')
const banking = element<HTMLInputElement>('bank')
const expand = element('expand')
const sound = element('sound')
const keys = new Set<string>()
let flight: Flight
let mission: Mission
type Mode = 'loading' | 'logo' | 'title' | 'intro' | 'flying' | 'paused' | 'ending' | Result
const labels: Partial<Record<Mode, string>> = {
  won: 'City saved',
  empty: 'Out of fuel',
  wreck: 'Hull breached',
  paused: 'Mission paused',
}
const cityScores = createRecords()
const reachScores = createRecords(reachPaths.length + 1, 'dragon-force:scores:reach:v2')
let records = cityScores
const menu = element('menu')
const creditsPanel = element<HTMLDialogElement>('credits')
const leaderboard = element<HTMLDialogElement>('leaderboard')
let intro: Awaited<ReturnType<typeof createIntro>>
let fallCamera: ReturnType<typeof createFallCamera> | undefined
let cinematicTime = 0
let introMouse = true
let mode: Mode = 'loading'
let cockpit = false
let showPaths = false
let world: World
let hud: ReturnType<typeof createHud>
let effects: ReturnType<typeof createEffects>
let pointer: { id: number; x: number; y: number; dragged: boolean } | undefined
let mouseFiring = false
let noticeTimer = 0
let elapsed = 0
let damageFlash = 0
let last = 0
let redraw = true

function notify(message: string) {
  hint.textContent = message
  hint.style.opacity = '1'
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => (hint.style.opacity = '0'), 2200)
}

function setMode(next: Mode) {
  document.body.dataset.mode = mode = next
  keys.clear()
  mouseFiring = false
  mission.releaseTrigger()
  pointer = undefined
  last = performance.now()
  redraw = true
  if (next !== 'flying') {
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    audio.update(false, 0)
  }
  const ended = next === mission.result
  if (next === 'logo' || next === 'title') {
    cinematicTime = 0
    audio.title()
  }
  if (next === 'won')
    records.record({
      fuel: mission.fuel,
      hull: flight.hull,
      shots: mission.shots,
      rams: mission.rams,
      boss: world.extended,
    })
  status.textContent = next === 'won' && world.extended ? 'Reach saved' : (labels[next] ?? '')
  element('finish').textContent =
    next === 'won' ? 'Mission time  ' + finishTime(mission.fuel) + '  ·  Hull ' + flight.hull + '%' : ''
  element('summary').textContent = ended
    ? world.extended
      ? mission.shots +
        mission.rams -
        Number(next === 'won') +
        ' / ' +
        reachPaths.length +
        ' patrols  ·  ' +
        (next === 'won' ? 'Vesper defeated' : timeLeft(mission.fuel) + ' left')
      : mission.shots + ' shot down  ·  ' + mission.rams + ' rammed  ·  ' + timeLeft(mission.fuel) + ' left'
    : ''
  startButton.disabled = false
  startButton.querySelector('span')!.textContent = ended ? 'Play again' : 'Resume'
  if (ended) {
    hint.style.opacity = '0'
    audio.finish(next === 'won')
  }
  hud.resize()
}

function reset() {
  const { spawn, heading, pitch } = world.level
  mission.reset(spawn, heading, pitch)
  fallCamera = undefined
  damageFlash = elapsed = 0
  element('impact').style.opacity = '0'
  hint.style.opacity = '0'
  cockpit = false
  effects.clear()
}

function mainMenu(logo = false) {
  intro.restore()
  reset()
  setMode(logo ? 'logo' : 'title')
}

function watch(mouse: boolean) {
  introMouse = mouse
  cinematicTime = 0
  world.flock.setPaths(false)
  setMode('intro')
  intro.update(0)
  audio.intro(0)
}

function pause() {
  if (mode === 'flying') {
    setMode('paused')
    audio.clear()
  }
}

async function start(mouse = true) {
  if (mode === 'loading' || controls.open) return
  const fresh = mode !== 'paused'
  if (fresh) {
    intro.restore()
    reset()
    world.flock.setPaths(showPaths)
  }
  setMode('flying')
  canvas.focus({ preventScroll: true })
  element('drag-tip').hidden = !mouse
  if (fresh)
    notify(
      world.extended
        ? 'Fly straight ahead · Pan to dodge · F locks the cannon'
        : 'Shoot or ram all four dragons before fuel runs out',
    )
  if (mouse && !matchMedia('(pointer: coarse)').matches) {
    try {
      await canvas.requestPointerLock()
    } catch {
      if (mode === 'flying') notify('Drag to steer · Esc to pause')
    }
  } else if (!fresh && !mouse)
    notify(world.extended ? 'Arrow keys to pan · Esc to pause' : 'Arrow keys to aim · Esc to pause')
}

function toggleHelp() {
  if (controls.open) {
    controls.close()
    return
  }
  pause()
  element('continue').textContent = mode === 'paused' ? 'Resume mission' : 'Back'
  controls.showModal()
}

function setupSound() {
  try {
    audio.init(new AudioContext())
  } catch {
    // Audio may be unavailable. Flight and results must still work.
    sound.style.display = 'none'
    return
  }
  const resume = () => audio.resume()
  window.addEventListener('keydown', resume, true)
  window.addEventListener('pointerdown', resume, true)
  window.addEventListener('click', resume, true)
}

function toggleSound() {
  audio.toggle()
  if (audio.enabled) {
    if (mode === 'title' || mode === 'logo') audio.title()
    if (mode === 'intro') audio.intro(cinematicTime)
    if (mode === mission.result) audio.finish(mode === 'won')
  }
  sound.setAttribute('aria-pressed', String(audio.enabled))
  sound.title = (audio.enabled ? 'Mute' : 'Enable sound') + ' (M)'
  sound.setAttribute('aria-label', sound.title)
}

function command(code: string) {
  switch (code) {
    case 'Space':
      mission.pullTrigger()
      break
    case 'KeyC':
      cockpit = !cockpit
      notify(cockpit ? 'Cockpit view' : 'Chase view')
      break
    case 'KeyR':
      mission.tracking = -1
      flight.level()
      break
    case 'KeyP':
      world.flock.setPaths((showPaths = !showPaths))
      notify(showPaths ? 'Flight paths on' : 'Flight paths off')
      break
    case 'KeyF':
      const index = mission.trackNext()
      if (index === -1) notify('No dragon in range ahead')
      else if (index === world.flock.boss?.index) notify('Cannon locked · Vesper')
      else
        notify(
          world.extended
            ? 'Cannon locked · Dragon ' + (index + 1)
            : 'Tracking dragon ' + (index + 1) + ' · Steer to release',
        )
      break
    case 'Home':
      reset()
      notify('Mission restarted')
      break
  }
}

function steer(dx: number, dy: number) {
  if (mode !== 'flying' || (!dx && !dy)) return
  if (!world.extended && mission.tracking !== -1) {
    mission.tracking = -1
    hint.style.opacity = '0'
  }
  flight.steer(dx * sensitivity.valueAsNumber, dy * sensitivity.valueAsNumber * (invert.checked ? -1 : 1))
}

function selectLevel(reach: boolean) {
  world.selectLevel(reach)
  flight = reach ? new ReachFlight() : new Flight()
  flight.contacts = world.flock.contacts
  mission = new Mission(flight, world.flock)
  records = reach ? reachScores : cityScores
  document.title = 'Dragon Force · ' + world.level.name
  element('ranking').textContent = world.level.name + ' · High scores'
  element('objective').textContent = reach
    ? 'Fly forward automatically. Pan with the mouse or arrows. Lock the cannon on dragons ahead and fire. Missed patrols lower your score. Dodge fireballs and defeat Vesper at the far end.'
    : 'Shoot or ram all four dragons before fuel runs out. Fire when the sight turns amber. Ramming is safe, but hitting scenery damages the hull. Hovering still uses fuel. Steer to release tracking.'
  element('score-rule').textContent = reach
    ? 'Defeat Vesper to qualify. Most dragons down wins, then fastest time and remaining hull.'
    : 'The five fastest victories on this device. Hull strength breaks a tie.'
  for (const label of document.querySelectorAll<HTMLElement>('[data-reach-label]')) {
    label.dataset.cityLabel ??= label.textContent!
    label.textContent = reach ? label.dataset.reachLabel! : label.dataset.cityLabel
  }
  bindings.refresh()
  element('mission-name').textContent = reach ? districts[0] : 'Island defence'
  element<HTMLInputElement>(reach ? 'reach' : 'city').checked = true
  // Starting a mission resets effects. Browsing levels keeps the title track playing.
  const { spawn, heading, pitch } = world.level
  mission.reset(spawn, heading, pitch)
}

function registerMenu() {
  for (const id of ['city', 'reach']) {
    element(id).onchange = () => {
      selectLevel(id === 'reach')
      const url = new URL(location.href)
      if (world.extended) url.searchParams.set('level', 'reach')
      else url.searchParams.delete('level')
      history.replaceState(null, '', url)
    }
  }
  const art = element('art')
  art.onclick = () => {
    const classic = document.body.toggleAttribute('data-classic')
    art.querySelector('span')!.textContent = classic ? 'Modern art' : 'Classic art'
    art.title = classic ? 'Switch to the new artwork' : 'Switch to the original 2004 artwork'
    if (mode === 'logo') cinematicTime = 0
  }
  // Pointer clicks on the toolbar should leave Enter available to start a mission.
  document.querySelector('nav')!.addEventListener('click', (event) => {
    if (event.detail && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  })
  for (const [name, role] of credits) {
    const dt = document.createElement('dt')
    const dd = document.createElement('dd')
    dt.textContent = name
    dd.textContent = role
    element('team-list').append(dt, dd)
  }
  for (const id of ['direct', 'skip', 'quick-start']) {
    const button = element<HTMLButtonElement>(id)
    button.disabled = false
    button.onclick = (e) => start(e.detail !== 0)
  }
  element<HTMLButtonElement>('next').disabled = false
  element('next').onclick = () => setMode('title')
  element('watch').onclick = (e) => watch(e.detail !== 0)
  element('return-title').onclick = element('back-title').onclick = () => mainMenu()
  element('options').onclick = toggleHelp
  element('team').onclick = () => creditsPanel.showModal()
  element('scores').onclick = () => {
    records.draw()
    leaderboard.showModal()
  }
}

function menuKey(event: KeyboardEvent) {
  if (mode !== 'title' && mode !== 'intro' && mode !== 'logo') return false
  const { code } = event
  if (code === 'Escape') {
    event.preventDefault()
    if (!event.repeat) mainMenu(mode === 'title')
  } else if (mode === 'title' && (code === 'ArrowUp' || code === 'ArrowDown')) {
    event.preventDefault()
    const items = [...menu.querySelectorAll('button')]
    const i = items.findIndex((item) => item === document.activeElement)
    items[i === -1 ? 0 : (i + (code === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
  } else if (code === 'Space' || code === 'Enter') {
    if (code === 'Enter' && event.target instanceof HTMLButtonElement) return true
    event.preventDefault()
    if (!event.repeat) {
      if (code === 'Space' || mode === 'intro') start(false)
      else if (mode === 'logo') setMode('title')
      else watch(false)
    }
  }
  return true
}

function registerControls() {
  startButton.onclick = (e) => start(e.detail !== 0)
  element('help').onclick = toggleHelp
  element('close').onclick = () => controls.close()
  element('continue').onclick = (e) => {
    controls.close()
    if (mode === 'paused') start(e.detail !== 0)
  }
  element('sound').onclick = toggleSound
  sensitivity.oninput = () =>
    (element('sensitivity-text').textContent = sensitivity.valueAsNumber.toFixed(1) + '×')
  banking.checked = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!document.fullscreenEnabled) expand.style.display = 'none'
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('Full screen unavailable')
    }
  }
  document.onfullscreenchange = () => {
    expand.setAttribute('aria-pressed', String(!!document.fullscreenElement))
    expand.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
    expand.setAttribute('aria-label', expand.title)
  }
  document.onpointerlockchange = () => {
    if (document.pointerLockElement === canvas) {
      element('drag-tip').hidden = true
      if (mode !== 'flying') document.exitPointerLock()
    } else pause()
  }
  document.onpointerlockerror = () => {
    if (mode === 'flying') notify('Drag to steer · Esc to pause')
  }
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) steer(e.movementX, e.movementY)
  })
  // Drag steering works on touchscreens and in browsers without pointer lock.
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || (mode !== 'flying' && mode !== 'paused')) return
    if (mode !== 'flying') {
      start()
      return
    }
    if (document.pointerLockElement === canvas) {
      mouseFiring = true
      mission.pullTrigger()
    } else if (!pointer) {
      canvas.setPointerCapture(e.pointerId)
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false }
    }
  }
  canvas.onpointermove = (e) => {
    if (!pointer || pointer.id !== e.pointerId) return
    if (!pointer.dragged && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) < 3) return
    pointer.dragged = true
    steer((e.clientX - pointer.x) * 1.6, (e.clientY - pointer.y) * 1.6)
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (pointer?.id === e.pointerId) {
      if (!pointer.dragged && e.type === 'pointerup') mission.pullTrigger()
      pointer = undefined
    }
    mouseFiring = false
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    const key = button.dataset.key!
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId)
      keys.add(key)
      command(key)
    }
    button.onpointerup = button.onpointercancel = () => keys.delete(key)
  }
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    last = performance.now()
    if (document.hidden) {
      pause()
      audio.clear()
    } else if (mode === 'title' || mode === 'logo') audio.title()
  })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || mode === 'loading') return
    if (leaderboard.open || creditsPanel.open) return
    if (controls.open && bindings.capture(e)) return
    const code = bindings.resolve(e.code)
    if (code === 'KeyM' && !controls.open && !e.repeat) {
      toggleSound()
      return
    }
    if (mode === 'ending') return
    if (code === 'KeyK' && !e.repeat && mode !== 'intro' && mode !== 'logo') {
      toggleHelp()
      return
    }
    if (controls.open) return
    if (menuKey(e)) return
    if (code === 'Escape') {
      if (mission.result) {
        mainMenu()
        return
      }
      pause()
      return
    }
    if (e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(e.code)) return
    if (mode !== 'flying') {
      if (e.repeat) return
      if (code === 'Enter' || code === 'KeyW') {
        e.preventDefault()
        start(false)
      } else return
    }
    if (code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Home') e.preventDefault()
    if (!code || e.repeat) return
    if (!world.extended && code.startsWith('Arrow') && mission.tracking !== -1) {
      mission.tracking = -1
      hint.style.opacity = '0'
    }
    keys.add(code)
    command(code)
  })
  window.addEventListener('keyup', (e) => keys.delete(bindings.resolve(e.code)))
}

function updateMission(dt: number) {
  mission.update(
    dt,
    {
      thrust: keys.has('KeyW'),
      brake: keys.has('KeyS'),
      boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      horizontal: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
      vertical: Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')),
    },
    mouseFiring || keys.has('Space'),
  )
  let lastHit = -1
  for (const event of mission.events) {
    switch (event.kind) {
      case 'fire':
        audio.fire()
        break
      case 'wall':
        effects.burst(event.position, false)
        audio.wall()
        break
      case 'impact':
        damageFlash = 1
        audio.impact()
        notify('Impact  −' + event.damage + ' hull')
        break
      case 'lowFuel':
        notify('Low fuel · 30 seconds left')
        audio.lowFuel()
        break
      case 'bossArrival':
        notify('Vesper · Lock the cannon and dodge fireballs')
        break
      case 'bossHit':
        effects.burst(event.position, false)
        audio.wall()
        break
      case 'fireball':
        audio.fireball()
        break
      case 'shot':
      case 'ram':
        lastHit = event.index
        effects.burst(event.position, true)
        audio.dragon()
        if (world.extended) {
          if (event.index !== world.flock.boss?.index)
            notify('Dragon ' + (event.index + 1) + (event.kind === 'ram' ? ' rammed' : ' shot down'))
          break
        }
        notify(
          'Dragon ' +
            (event.index + 1) +
            (event.kind === 'ram' ? ' rammed' : ' shot down') +
            '  ·  ' +
            world.flock.remaining +
            ' left',
        )
        break
    }
  }
  // A single round can take out more than one dragon in a simulation tick.
  if (lastHit !== -1 && mission.result === 'won' && audio.dragonPlaying) {
    fallCamera = createFallCamera(
      world.camera,
      world.flock,
      lastHit,
      matchMedia('(prefers-reduced-motion: reduce)').matches,
    )
  }
}

async function boot() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  world = await createWorld()
  const { camera, scene, ship, sky, jets } = world
  hud = createHud(world)
  effects = createEffects(world)
  intro = await createIntro(world)
  setupSound()
  selectLevel(new URLSearchParams(location.search).get('level') === 'reach')
  registerControls()
  registerMenu()
  function size() {
    redraw = true
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = flightFov(camera.aspect)
    camera.updateProjectionMatrix()
  }
  size()
  window.addEventListener('resize', size)
  setMode('logo')

  renderer.setAnimationLoop((time) => {
    if (document.hidden) return
    let dt = Math.max(0, (time - last) / 1000)
    last = time
    if (mode === 'logo') {
      cinematicTime += Math.min(dt, 0.1)
      if (cinematicTime >= 3.2 && !document.activeElement?.closest('#splash')) setMode('title')
      return
    }
    if (mode === 'title' || mode === mission.result) return
    if (mode === 'intro') {
      cinematicTime += Math.min(dt, 0.1)
      if (cinematicTime >= duration) {
        void start(introMouse)
        dt = 0
      } else {
        intro.update(cinematicTime)
        audio.intro(cinematicTime)
        world.followLight()
        renderer.render(scene, camera)
        return
      }
    }
    if (!redraw && !damageFlash && mode === 'paused') return
    redraw = false
    if (mode === 'flying' || mode === 'ending') {
      elapsed += dt
      // The last hit fixes the score. Let the dragon fall and the sparks
      // fade without advancing flight, combat or fuel during its cry.
      if (mode === 'flying') updateMission(dt)
      else world.flock.update(dt, fallCamera?.dragon)
      if (mission.result) {
        if (!audio.dragonPlaying) {
          setMode(mission.result)
          return
        }
        if (mode !== 'ending') setMode('ending')
      }
    }
    if (fallCamera) {
      // Keep Voyager out of the shot, especially after a close-range ram.
      ship.visible = false
      fallCamera.update(dt)
    } else flight.pose(ship, camera, cockpit)
    if (mode === 'flying' || mode === 'ending') effects.update(dt, mission)
    if (!banking.checked) ship.rotation.z = 0
    sky.position.copy(camera.position)
    jets(flight.speed, elapsed)
    damageFlash = Math.max(0, damageFlash - dt * 1.7)
    element('impact').style.opacity = String(damageFlash)
    audio.update(mode === 'flying', flight.speed)
    world.followLight()
    if (world.extended) {
      const index = T.MathUtils.clamp(
        Math.round(flight.position.x / districtSpacing) + 2,
        0,
        districts.length - 1,
      )
      const label = element('mission-name')
      const district = world.flock.boss?.active ? 'Boss encounter' : districts[index]
      if (label.textContent !== district) label.textContent = district
    }
    renderer.render(scene, camera)
    if (!fallCamera) hud.draw(mode === 'flying', mission)
  })
}

boot().catch((error) => {
  console.error(error)
  status.textContent = 'Could not load the flight scene. Check WebGL 2 support and reload.'
})
