import { MathUtils, Vector3 } from 'three'
import type { Flight } from './flight'
import { startFuel, timeLeft, fuelRate, type Mission } from './mission'
import type { World } from './world'
import { districtSpacing, halfLength } from './reach-paths'

const ice = '#81f6ff'
const gold = '#ffbb5c'
const tau = 2 * Math.PI
const point = new Vector3()
const offset = new Vector3()
const wrap = (a: number) => MathUtils.euclideanModulo(a + 180, 360) - 180

export function createHud(world: World) {
  const { camera } = world
  const canvas = document.querySelector<HTMLCanvasElement>('#instruments')!
  const ctx = canvas.getContext('2d')!
  const radarLabel = document.querySelector<HTMLElement>('#radar-label')!
  const speed = document.querySelector<HTMLElement>('#speed')!
  const altitude = document.querySelector<HTMLElement>('#height')!
  const hull = document.querySelector<HTMLElement>('#hull')!
  const meter = document.querySelector<HTMLElement>('#meter')!
  const fuel = document.querySelector<HTMLElement>('#fuel')!
  const clock = document.querySelector<HTMLElement>('#clock')!
  const fuelMeter = document.querySelector<HTMLElement>('#fuel-meter')!
  const remaining = document.querySelector<HTMLElement>('#remaining')!
  let w = 0,
    h = 0,
    radius = 0,
    stale = true
  let targetX = 0,
    targetY = 0
  const resize = () => {
    w = innerWidth
    h = innerHeight
    const dpi = Math.min(devicePixelRatio, 2)
    canvas.width = w * dpi
    canvas.height = h * dpi
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
    radius = Math.min(w < 760 || h < 560 ? 45 : 92, Math.max(45, h * 0.083))
    document.documentElement.style.setProperty('--diameter', radius * 2 + 'px')
    stale = true
  }
  resize()
  window.addEventListener('resize', resize)

  function segment(x: number, y: number, a: number, b: number) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(a, b)
    ctx.stroke()
  }
  function circle(r: number, fill = false, x = 0, y = 0) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    if (fill) ctx.fill()
    else ctx.stroke()
  }

  function compass(flight: Flight) {
    if (w < 830 || h < 500) return
    ctx.save()
    const course = MathUtils.euclideanModulo((-flight.viewYaw * 360) / tau, 360)
    const width = Math.min(w * 0.31, 460)
    ctx.translate(w / 2, Math.max(24, h * 0.04))
    ctx.font = '500 14px "Barlow Condensed"'
    ctx.textAlign = 'center'
    for (let d = 0; d < 360; d += 5) {
      const x = (wrap(d - course) * width) / 105
      if (Math.abs(x) > width / 2) continue
      ctx.globalAlpha = Math.min(1, 1.6 - (Math.abs(x) / width) * 3)
      ctx.strokeStyle = '#c6edf9'
      segment(x, 0, x, d % 15 ? 5 : 10)
      if (d % 15 === 0) {
        ctx.fillStyle = '#e7f7ff'
        ctx.fillText(['N', 'E', 'S', 'W'][d / 90] || String(d), x, 26)
      }
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = ice
    ctx.beginPath()
    ctx.moveTo(-5, -11)
    ctx.lineTo(5, -11)
    ctx.lineTo(0, -3)
    ctx.fill()
    ctx.restore()
  }

  function radar(flight: Flight, tracked: number) {
    if (stale) {
      const bounds = radarLabel.getBoundingClientRect()
      targetX = bounds.x + bounds.width / 2
      targetY = bounds.top - radius - 13
      stale = false
    }
    const cos = Math.cos(flight.viewYaw),
      sin = Math.sin(flight.viewYaw)
    ctx.save()
    ctx.translate(targetX, targetY)
    ctx.fillStyle = 'rgba(4,22,39,.64)'
    circle(radius, true)
    ctx.strokeStyle = '#a5f3ff98'
    circle(radius)
    ctx.strokeStyle = '#79dcf744'
    circle(radius * 0.53)
    segment(-radius, 0, radius, 0)
    segment(0, -radius, 0, radius)
    ctx.fillStyle = '#6ae5ff15'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, radius, -Math.PI / 2 - 0.69, -Math.PI / 2 + 0.69)
    ctx.fill()
    const range = world.extended ? 920 : Math.max(410, flight.position.length() * 1.12)
    function blip(v: Vector3, island: boolean, locked = false) {
      offset.subVectors(v, flight.position)
      const distance = Math.hypot(offset.x, offset.z)
      const k = radius / Math.max(range, distance * 1.08)
      const x = (offset.x * cos - offset.z * sin) * k
      const y = (offset.z * cos + offset.x * sin) * k
      if (island) {
        ctx.strokeStyle = '#9cd3e583'
        ctx.fillStyle = '#558b993b'
        ctx.save()
        ctx.beginPath()
        ctx.arc(0, 0, radius, 0, tau)
        ctx.clip()
        circle(267 * k, true, x, y)
        circle(267 * k, false, x, y)
        ctx.restore()
        return
      }
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.PI / 4)
      const distant = world.extended && distance > range && !locked
      ctx.fillStyle = ctx.shadowColor = locked ? ice : gold
      ctx.shadowBlur = distant ? 0 : 6
      if (distant) ctx.globalAlpha = 0.6
      const size = distant ? 1.6 : 2.7
      ctx.fillRect(-size, -size, size * 2, size * 2)
      ctx.restore()
    }
    if (world.extended) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, tau)
      ctx.clip()
      ctx.rotate(flight.viewYaw)
      ctx.scale(radius / range, radius / range)
      ctx.translate(-flight.position.x, -flight.position.z)
      ctx.fillStyle = '#558b993b'
      ctx.fillRect(-halfLength, -330, 2 * halfLength, 660)
      ctx.strokeStyle = '#9cd3e583'
      ctx.lineWidth = 10
      ctx.strokeRect(-halfLength, -330, 2 * halfLength, 660)
      ctx.fillStyle = '#6ae5ff88'
      for (let i = -2; i <= 2; i++)
        for (const z of [-175, 175]) ctx.fillRect(i * districtSpacing - 215, z - 70, 430, 140)
      ctx.restore()
    } else blip(world.island.position, true)
    world.flock.dragons.forEach((dragon, i) => {
      if (world.extended && dragon.position.x < flight.position.x - 40) return
      if (world.flock.isAlive(i) && i !== tracked) blip(dragon.position, false)
    })
    if (world.flock.isAlive(tracked)) blip(world.flock.dragons[tracked].position, false, true)
    ctx.fillStyle = ice
    ctx.beginPath()
    ctx.moveTo(0, -8)
    ctx.lineTo(5, 6)
    ctx.lineTo(0, 3)
    ctx.lineTo(-5, 6)
    ctx.fill()
    ctx.restore()
  }

  function markers(flight: Flight, tracked: number) {
    ctx.save()
    ctx.font = '600 15px "Barlow Condensed"'
    ctx.textAlign = 'center'
    world.flock.dragons.forEach((dragon, i) => {
      if (!world.flock.isAlive(i)) return
      const locked = i === tracked
      point.copy(dragon.position).project(camera)
      if (Math.abs(point.x) > 0.97 || Math.abs(point.y) > 0.94 || point.z > 1 || point.z < -1) return
      const range = flight.position.distanceTo(dragon.position)
      if (world.extended && range > 1100 && !locked) return
      const x = ((1 + point.x) * w) / 2
      const y =
        ((1 - point.y) * h) / 2 -
        Math.min(h * 0.23, Math.max(14, ((i === world.flock.boss?.index ? 34 : 9) * h) / range))
      ctx.strokeStyle = locked ? ice : gold
      ctx.fillStyle = locked ? ice : '#ffcd87'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x - 6, y - 4)
      ctx.lineTo(x, y)
      ctx.lineTo(x + 6, y - 4)
      ctx.stroke()
      if (i === world.flock.boss?.index) {
        ctx.fillText(locked ? 'LOCKED' : 'VESPER', x, y - 10)
      } else if (locked || range < 165) {
        ctx.fillText((locked ? 'Dragon ' + (i + 1) + '   ' : '') + Math.round(range) + ' u', x, y - 10)
      }
    })
    ctx.restore()
  }

  function bossMeter() {
    const boss = world.flock.boss!
    const width = Math.min(300, w * 0.44)
    const y = w < 830 ? 76 : Math.max(42, h * 0.057)
    const cell = width / boss.maxHealth
    ctx.save()
    ctx.translate(w / 2, y)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#070a1bcc'
    ctx.fillRect(-width / 2 - 9, -21, width + 18, 37)
    ctx.font = '600 16px "Barlow Condensed"'
    ctx.fillStyle = boss.charging ? '#ffc864' : '#f6e5ff'
    ctx.fillText(boss.charging ? 'VESPER   /   FIREBALL' : 'VESPER', 0, -4)
    for (let i = 0; i < boss.maxHealth; i++) {
      ctx.fillStyle = i >= boss.health ? '#332c48' : boss.charging ? '#ffa344' : '#e187ff'
      ctx.fillRect(-width / 2 + i * cell + 1, 3, cell - 2, 7)
    }
    ctx.restore()
  }

  function draw(flying: boolean, mission: Mission) {
    const flight = mission.ship
    ctx.clearRect(0, 0, w, h)
    ctx.shadowColor = '#020916'
    ctx.shadowBlur = 5
    ctx.lineWidth = 1
    ctx.strokeStyle = '#e4fdffdb'
    ctx.save()
    ctx.lineWidth = 1.5
    if (flying) {
      const aligned = mission.sight(point)
      point.project(camera)
      ctx.translate(((1 + point.x) * w) / 2, ((1 - point.y) * h) / 2)
      if (aligned) {
        ctx.strokeStyle = gold
        ctx.lineWidth = 2.5
      }
      const age = mission.bolt.age
      circle(age && age < 6 ? 16 : 12)
      for (let i = 0; i < 4; i++) {
        segment(15, 0, 22, 0)
        ctx.rotate(Math.PI / 2)
      }
      ctx.fillStyle = aligned ? gold : ice
      circle(aligned ? 4 : 2, true)
      if (age) {
        ctx.strokeStyle = ice
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + tau * mission.reloadProgress)
        ctx.stroke()
      }
    }
    ctx.restore()
    markers(flight, mission.tracking)
    if (world.flock.boss?.active) bossMeter()
    else compass(flight)
    radar(flight, mission.tracking)
    const velocity = String(Math.round(flight.speed))
    const height = String(Math.round(flight.position.y))
    if (speed.textContent !== velocity) speed.textContent = velocity
    if (altitude.textContent !== height) altitude.textContent = height
    const count = world.extended
      ? mission.shots + mission.rams + ' / 10 down'
      : world.flock.remaining + (world.flock.remaining === 1 ? ' dragon' : ' dragons')
    if (remaining.textContent !== count) remaining.textContent = count
    const units = String(Math.ceil(mission.fuel))
    if (fuel.textContent !== units || !fuelMeter.style.width) {
      fuel.textContent = units
      clock.textContent = timeLeft(mission.fuel)
      fuelMeter.style.width = (100 * mission.fuel) / startFuel + '%'
      fuel.parentElement!.classList.toggle('low', mission.fuel <= fuelRate * 30)
    }
    const health = flight.hull
    if (meter.style.getPropertyValue('--hull') === health + '%') return
    hull.textContent = health + '%'
    meter.style.setProperty('--hull', health + '%')
    meter.style.setProperty('--health', health > 50 ? ice : health > 25 ? gold : '#ff6d58')
  }
  return { draw, resize }
}
