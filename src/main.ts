import './style.css'
import * as T from 'three'
import { createWorld, heading, pitch, spawn, type World } from './world'
import { Flight } from './flight'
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
const aim = new T.Vector3()
type Mode = 'loading' | 'ready' | 'flying' | 'paused' | 'wreck'
let mode: Mode = 'loading'
let tracking = -1
let cockpit = false
let showPaths = false
let world: World
let hud: ReturnType<typeof createHud>
let effects: ReturnType<typeof createEffects>
let pointer: { id: number; x: number; y: number } | undefined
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
  pointer = undefined
  last = performance.now()
  redraw = true
  if (next !== 'flying') {
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    audio.update(false, 0)
  }
  status.textContent = next === 'wreck' ? 'Hull breached' : next === 'paused' ? 'Flight paused' : ''
  startButton.disabled = false
  startButton.querySelector('span')!.textContent =
    next === 'wreck' ? 'Fly again' : next === 'paused' ? 'Resume' : 'Start flight'
  hud.resize()
}

function reset() {
  flight.reset(spawn, heading, pitch)
  tracking = -1
  damageFlash = elapsed = 0
  element('impact').style.opacity = '0'
  hint.style.opacity = '0'
  cockpit = false
  world.flock.reset()
  effects.clear()
}

function pause() {
  if (mode === 'flying') setMode('paused')
}

async function start(mouse = true) {
  if (mode === 'loading' || controls.open) return
  if (mode === 'wreck') reset()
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
  const resume = mode === 'flying'
  pause()
  element('continue').textContent = resume || mode === 'paused' ? 'Resume flight' : 'Back'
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
    case 'KeyC':
      cockpit = !cockpit
      notify(cockpit ? 'Cockpit view' : 'Chase view')
      break
    case 'KeyR':
      tracking = -1
      flight.level()
      break
    case 'KeyP':
      world.flock.setPaths((showPaths = !showPaths))
      notify(showPaths ? 'Flight paths on' : 'Flight paths off')
      break
    case 'KeyF':
      tracking = (tracking + 1) % world.flock.dragons.length
      notify('Tracking dragon ' + (tracking + 1) + ' · Steer to release')
      break
    case 'Home':
      reset()
      notify('Returned to island approach')
      break
  }
}

function steer(dx: number, dy: number) {
  if (mode !== 'flying' || (!dx && !dy)) return
  if (tracking !== -1) {
    tracking = -1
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
    if (e.button !== 0 || mode === 'loading') return
    if (mode !== 'flying') {
      start()
      return
    }
    if (document.pointerLockElement === canvas) keys.add('Space')
    else if (!pointer) {
      canvas.setPointerCapture(e.pointerId)
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
  }
  canvas.onpointermove = (e) => {
    if (!pointer || pointer.id !== e.pointerId) return
    steer((e.clientX - pointer.x) * 1.6, (e.clientY - pointer.y) * 1.6)
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (pointer?.id === e.pointerId) pointer = undefined
    if (document.pointerLockElement === canvas) keys.delete('Space')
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
    if (code.startsWith('Arrow') && tracking !== -1) {
      tracking = -1
      hint.style.opacity = '0'
    }
    keys.add(code)
    command(code)
  })
  window.addEventListener('keyup', (e) => keys.delete(bindings.resolve(e.code)))
}

function updateFlight(dt: number) {
  if (tracking >= 0 && flight.hitCooldown < 0.7) {
    aim.subVectors(world.flock.dragons[tracking].position, flight.position)
    const targetYaw = Math.atan2(-aim.x, -aim.z)
    const targetPitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const turn = wrapAngle(targetYaw - flight.yaw)
    const tilt = T.MathUtils.clamp(targetPitch, -1.3, 1.3) - flight.pitch
    const gain = (1 - Math.exp(-6 * dt)) / T.MathUtils.degToRad(0.12)
    flight.steer(-turn * gain, -tilt * gain)
  }
  const hull = flight.hull
  flight.update(dt, {
    thrust: keys.has('KeyW'),
    brake: keys.has('KeyS'),
    boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    horizontal: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
    vertical: Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')),
  })
  if (flight.hull < hull) {
    tracking = -1
    damageFlash = 1
    audio.impact()
    if (flight.hull <= 0) {
      hint.style.opacity = '0'
      setMode('wreck')
    } else notify('Impact  −' + (hull - flight.hull) + ' hull')
  }
}

function wrapAngle(radians: number) {
  return Math.atan2(Math.sin(radians), Math.cos(radians))
}

async function boot() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  world = await createWorld()
  const { camera, scene, ship, flock, sky, jets } = world
  hud = createHud(world, flight)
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

  renderer.setAnimationLoop((time) => {
    const advance = mode === 'flying' || (mode === 'ready' && !controls.open)
    // Reduce GPU use while waiting to launch or paused. Still draw promptly
    // after a resize, and let the damage flash fade on the last hit.
    if (!redraw && !damageFlash && mode !== 'flying' && time - last < (advance ? 32 : 500)) return
    redraw = false
    const dt = T.MathUtils.clamp((time - last) / 1000, 0, 0.1)
    last = time
    if (advance) {
      elapsed += dt
      flock.update(dt)
      if (mode === 'flying') updateFlight(dt)
    }
    flight.pose(ship, camera, cockpit)
    if (!banking.checked) ship.rotation.z = 0
    sky.position.copy(camera.position)
    jets(flight.speed, elapsed)
    const flash = effects.update(dt, mode === 'flying', keys.has('Space'))
    damageFlash = Math.max(0, damageFlash - dt * 1.7)
    element('impact').style.opacity = String(damageFlash)
    audio.update(mode === 'flying', flight.speed)
    renderer.render(scene, camera)
    hud.draw(tracking, mode === 'flying', flash, effects.impactPoint)
  })
}

boot().catch((error) => {
  console.error(error)
  status.textContent = 'Could not load the flight scene. Check WebGL 2 support and reload.'
})
