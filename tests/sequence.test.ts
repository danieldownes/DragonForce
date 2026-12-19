import assert from 'node:assert/strict'
import test from 'node:test'
import { fuelRate, startFuel } from '../src/mission.ts'
import { finishTime, rank, type Score } from '../src/records.ts'
import { arrival, credits, duration, jump, sequenceAt } from '../src/sequence.ts'

const tick = 1 / 60

test('the intro follows the original clock and hands over after 75 of the 500 fuel units', () => {
  assert.equal(jump, 50 / 3)
  assert.equal(arrival, 20)
  assert.equal(duration, 25)
  assert.equal(duration * fuelRate + startFuel, 500)
  assert.deepEqual(sequenceAt(-tick), sequenceAt(0))
  for (const [time, before, after] of [
    [10 / 3, 'cockpit', 'launch'],
    [jump, 'launch', 'jump'],
    [arrival, 'jump', 'arrival'],
    [duration, 'arrival', 'mission'],
  ] as const) {
    assert.equal(sequenceAt(time - tick).scene, before)
    assert.equal(sequenceAt(time).scene, after)
  }
})

test('the engine lifts, accelerates, boosts into hyperspace and coasts to a stop', () => {
  assert.equal(sequenceAt(0).thrust, 0)
  assert.equal(sequenceAt(10 / 3).thrust, 8)
  assert.equal(sequenceAt(13 / 3).thrust, 12)
  assert.equal(sequenceAt(25 / 3).thrust, 75)
  assert.equal(sequenceAt(44 / 3).thrust, 75)
  assert.equal(sequenceAt(jump).thrust, 110)
  assert.equal(sequenceAt(arrival).thrust, 60)
  assert.equal(sequenceAt(duration - 1).thrust, 12)
  assert.equal(sequenceAt(duration + tick).thrust, 0)
})

test('the four student credits run in order and clear before the mission starts', () => {
  const names = ['Adrian Ashley', 'Daniel Downes', 'Jonathan Haynes', 'Javid Mahdavi']
  const cuts = [0, 20 / 3, 40 / 3, 60 / 3, 70 / 3]
  names.forEach((name, i) => {
    assert.equal(credits[sequenceAt(cuts[i]).credit][0], name)
    assert.equal(credits[sequenceAt(cuts[i + 1] - tick).credit][0], name)
  })
  assert.equal(sequenceAt(70 / 3).credit, -1)
  assert.equal(sequenceAt(duration).credit, -1)
})

const win: Score = { fuel: 300, hull: 100, shots: 3, rams: 1 }

test('only the five fastest victories qualify, with higher hull breaking a time tie', () => {
  const fast = { ...win, fuel: 300.05, hull: 10, shots: 0, rams: 4 }
  const tied = { ...win, hull: 90, shots: 4, rams: 0 }
  const fourth = { ...win, fuel: 200 }
  const fifth = { ...win, fuel: 100 }
  const slow = { ...win, fuel: 0.05 }
  assert.deepEqual(rank([slow, tied, fourth, win, fast, fifth]), [fast, win, tied, fourth, fifth])
})

test('damaged records and unsuccessful runs cannot displace a valid result', () => {
  const records = [
    null,
    {},
    { ...win, fuel: NaN },
    { ...win, fuel: '300' },
    { ...win, fuel: startFuel + 1 },
    { ...win, fuel: 0 },
    { ...win, hull: 0 },
    { ...win, hull: 101 },
    { ...win, hull: 99.5 },
    { ...win, shots: 2 },
    { ...win, shots: 4 },
    { ...win, shots: 2.5, rams: 1.5 },
    { ...win, shots: -1, rams: 5 },
    { ...win, shots: 5, rams: -1 },
    win,
  ]
  assert.deepEqual(rank(records as Score[]), [win])
})

test('finish times exclude the intro and round elapsed mission ticks to hundredths', () => {
  assert.equal(finishTime(startFuel), '0:00.00')
  assert.equal(finishTime(424.95), '0:00.02')
  assert.equal(finishTime(245.05), '0:59.98')
  assert.equal(finishTime(245), '1:00.00')
  assert.equal(finishTime(0.05), '2:21.65')
})
