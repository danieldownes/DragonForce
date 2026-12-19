// Animation_Sequence used the same clock as fuel, at 0.05 units per tick.
// Keep the cut points in original units for comparison with the 2004 script.
import { fuelRate } from './mission'

export const duration = 75 / fuelRate
export const jump = 50 / fuelRate
export const arrival = 60 / fuelRate
export const credits = [
  ['Adrian Ashley', 'Space environment · Spacecraft modelling and dynamics · Space station · Hyperspace'],
  ['Daniel Downes', 'Alien city · Bézier curves · Collision detection · Physics · Sound editing · End music'],
  ['Jonathan Haynes', 'Spacecraft · Resources · Documentation'],
  ['Javid Mahdavi', 'Quality control · Testing'],
] as const

export function sequenceAt(seconds: number) {
  const t = Math.max(seconds, 0) * fuelRate
  const credit = t < 70 ? Math.floor(t / 20) : -1
  const scene = t < 10 ? 'cockpit' : t < 50 ? 'launch' : t < 60 ? 'jump' : t < 75 ? 'arrival' : 'mission'
  return { scene, credit, thrust: engineThrust(t) }
}

function engineThrust(t: number) {
  if (t < 10) return 0
  if (t < 13) return 8
  if (t < 25) return 12 + ((t - 13) * 63) / 12
  if (t < 44) return 75
  if (t < 50) return 75 + ((t - 44) * 35) / 6
  if (t < 60) return 110
  return Math.max(0, (75 - t) * 4)
}
