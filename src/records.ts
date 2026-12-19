import { fuelRate, startFuel } from './mission'

export type Score = { fuel: number; hull: number; shots: number; rams: number; boss?: boolean }
export function rank(scores: Score[], total = 4) {
  return scores
    .filter(
      (s) =>
        s &&
        Number.isFinite(s.fuel) &&
        s.fuel > 0 &&
        s.fuel <= startFuel &&
        Number.isInteger(s.hull) &&
        s.hull > 0 &&
        s.hull <= 100 &&
        Number.isInteger(s.shots) &&
        Number.isInteger(s.rams) &&
        s.shots >= 0 &&
        s.rams >= 0 &&
        (total === 4
          ? !s.boss && s.shots + s.rams === total
          : s.boss === true && s.shots >= 1 && s.shots + s.rams <= total),
    )
    .sort((a, b) => b.shots + b.rams - a.shots - a.rams || b.fuel - a.fuel || b.hull - a.hull)
    .slice(0, 5)
}

export function finishTime(fuel: number) {
  const hundredths = Math.round(((startFuel - fuel) * 100) / fuelRate)
  return Math.floor(hundredths / 6000) + ':' + ((hundredths % 6000) / 100).toFixed(2).padStart(5, '0')
}

// Keep the table usable for this page even if local storage is unavailable.
export function createRecords(total = 4, key = 'dragon-force:scores:v1') {
  let entries: Score[] = []
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) entries = rank(saved, total)
  } catch {
    /* Storage is optional. */
  }
  return {
    record(score: Score) {
      entries = rank([...entries, score], total)
      try {
        localStorage.setItem(key, JSON.stringify(entries))
      } catch {
        /* Keep in memory. */
      }
    },
    draw() {
      const table = document.querySelector<HTMLTableElement>('#times')!
      table.hidden = !entries.length
      document.getElementById('no-times')!.hidden = !!entries.length
      const list = table.tBodies[0]
      list.replaceChildren()
      entries.forEach((entry, i) => {
        const row = list.insertRow()
        for (const item of [i + 1, finishTime(entry.fuel), entry.hull + '%', entry.shots, entry.rams]) {
          row.insertCell().textContent = String(item)
        }
      })
    },
  }
}
