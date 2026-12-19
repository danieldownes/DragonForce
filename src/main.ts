import './style.css'
import * as T from 'three'
import { createWorld, type World } from './world'
import { Mission, timeLeft, type Result } from './mission'
import { Flight, heading, pitch, spawn } from './flight'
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
const flight = new Flight()
let mission: Mission
type Mode = 'loading' | 'ready' | 'flying' | 'paused' | Result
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
  const ended = !!mission.result
  status.textContent =
    next === 'won'
      ? 'City saved'
      : next === 'empty'
        ? 'Out of fuel'
        : next === 'wreck'
          ? 'Hull breached'
          : next === 'paused'
            ? 'Mission paused'
            : ''
  element('summary').textContent = ended
    ? mission.shots + ' shot down  ·  ' + mission.rams + ' rammed  ·  ' + timeLeft(mission.fuel) + ' left'
    : ''
  element('mode').textContent =
    next === 'won' ? 'Mission complete' : ended ? 'Mission failed' : 'Island defence'
  startButton.disabled = false
  startButton.querySelector('span')!.textContent = ended
    ? 'Play again'
    : next === 'paused'
      ? 'Resume'
      : 'Start mission'
  if (ended) {
    hint.style.opacity = '0'
    audio.finish(next === 'won')
  }
  hud.resize()
}

function reset() {
  mission.reset(spawn, heading, pitch)
  damageFlash = elapsed = 0
  element('impact').style.opacity = '0'
  hint.style.opacity = '0'
  cockpit = false
  effects.clear()
}

function pause() {
  if (mode === 'flying') setMode('paused')
}

async function start(mouse = true) {
  if (mode === 'loading' || controls.open) return
  if (mission.result) reset()
  setMode('flying')
  canvas.focus({ preventScroll: true })
  element('drag-tip').hidden = !mouse
  if (mouse && !matchMedia('(pointer: coarse)').matches) {
    try {
      await canvas.requestPointerLock()
    } catch {
      notify('Drag to steer · Esc to pause')
    }
  } else if (!mouse) notify('Arrow keys to aim · Esc to pause')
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

function toggleSound() {
  audio.toggle()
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
      notify('Tracking dragon ' + (index + 1) + ' · Steer to release')
      break
    case 'Home':
      reset()
      notify('Mission restarted')
      break
  }
}

function steer(dx: number, dy: number) {
  if (mode !== 'flying' || (!dx && !dy)) return
  if (mission.tracking !== -1) {
    mission.tracking = -1
    hint.style.opacity = '0'
  }
  flight.steer(dx * sensitivity.valueAsNumber, dy * sensitivity.valueAsNumber * (invert.checked ? -1 : 1))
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
  document.onpointerlockerror = () => notify('Drag to steer · Esc to pause')
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) steer(e.movementX, e.movementY)
  })
  // Drag steering works on touchscreens and in browsers without pointer lock.
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || mode === 'loading' || mission.result) return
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
    if (document.hidden) pause()
  })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || mode === 'loading') return
    if (controls.open && bindings.capture(e)) return
    const code = bindings.resolve(e.code)
    if (code === 'KeyK' && !e.repeat) {
      toggleHelp()
      return
    }
    if (controls.open) return
    if (code === 'KeyM' && !e.repeat) {
      toggleSound()
      return
    }
    if (code === 'Escape') {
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
    if (code.startsWith('Arrow') && mission.tracking !== -1) {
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
      case 'shot':
      case 'ram':
        effects.burst(event.position, true)
        audio.dragon()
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
  if (mission.result) setMode(mission.result)
}

async function boot() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  world = await createWorld()
  const { camera, scene, ship, flock, sky, jets } = world
  mission = new Mission(flight, flock)
  hud = createHud(world, flight, mission)
  effects = createEffects(world)
  reset()
  registerControls()
  function size() {
    redraw = true
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 1.2 ? Math.min(92, (56 * 1.2) / camera.aspect) : 56
    camera.updateProjectionMatrix()
  }
  size()
  window.addEventListener('resize', size)
  setMode('ready')

  let finishedAt = 0
  renderer.setAnimationLoop((time) => {
    const advance = mode === 'flying' || (mode === 'ready' && !controls.open)
    const aftermath = mode === 'won' && !controls.open && time - finishedAt < 2500
    // Reduce GPU use while waiting to launch or paused. Still draw promptly
    // after a resize, and let the damage flash fade on the last hit.
    if (!redraw && !damageFlash && mode !== 'flying' && time - last < (advance || aftermath ? 32 : 500))
      return
    redraw = false
    const dt = Math.max(0, (time - last) / 1000)
    last = time
    if (advance || aftermath) {
      elapsed += dt
      if (mode === 'flying') {
        updateMission(dt)
        if (mission.result) finishedAt = time
      } else flock.update(Math.min(dt, 0.1))
    }
    flight.pose(ship, camera, cockpit)
    if (advance || aftermath) effects.update(dt, mission)
    if (!banking.checked) ship.rotation.z = 0
    sky.position.copy(camera.position)
    jets(flight.speed, elapsed)
    damageFlash = Math.max(0, damageFlash - dt * 1.7)
    element('impact').style.opacity = String(damageFlash)
    audio.update(mode === 'flying', flight.speed)
    renderer.render(scene, camera)
    hud.draw(mode === 'flying')
  })
}

boot().catch((error) => {
  console.error(error)
  status.textContent = 'Could not load the flight scene. Check WebGL 2 support and reload.'
})
