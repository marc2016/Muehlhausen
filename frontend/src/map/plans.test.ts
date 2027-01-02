import { expect, test } from 'vitest'

import { doorOf, householdOf, type Villager } from './households'
import { isAway, jobOf, legOf, planOf, plansOf, tripAt } from './plans'
import { dayOf } from './routine'

const DOORS = 300,
  dateOf = (day: string) => Date.parse(`${day}T00:00Z`) / 864e5,
  // A week in which the children go to school, from Monday to Sunday
  WEEK = [6, 7, 8, 9, 10, 11, 12].map((d) =>
    dateOf(`2026-07-${String(d).padStart(2, '0')}`),
  ),
  [MONDAY, , WEDNESDAY, , , SATURDAY, SUNDAY] = WEEK,
  everybody = Array.from(
    { length: DOORS },
    (_, door) => householdOf(door).villagers,
  ).flat(),
  adults = everybody.filter(({ child }) => !child),
  children = everybody.filter(({ child }) => child),
  work = (v: Villager, date: number) =>
    planOf(v, date).filter(({ why }) => why === 'work')

test('everybody has the same plan whenever it is asked for', () => {
  for (const v of everybody.slice(0, 80)) {
    const plan = JSON.stringify(planOf(v, WEDNESDAY))
    planOf(v, MONDAY)
    expect(JSON.stringify(planOf(v, WEDNESDAY))).toBe(plan)
  }
})

test('nobody is in two places at once, and nobody is out late at night', () => {
  for (const date of WEEK)
    for (let door = 0; door < DOORS; door++)
      for (const [i, plan] of plansOf(door, date).entries()) {
        const { child } = householdOf(door).villagers[i]
        for (const [n, trip] of plan.entries()) {
          expect(trip.to).toBeGreaterThan(trip.from)
          expect(trip.from).toBeGreaterThanOrEqual(child ? 7 : 4.5)
          expect(trip.to).toBeLessThanOrEqual(child ? 18.75 : 22.75)
          if (n) expect(trip.from).toBeGreaterThanOrEqual(plan[n - 1].to)
          // The clock shows a full five minutes.
          expect((trip.from * 12) % 1).toBeCloseTo(0)
        }
      }
})

test('whoever has a job leaves at the same time on every working day', () => {
  const jobs = new Set(adults.map(jobOf))
  expect([...jobs].sort()).toEqual(
    ['commuter', 'desk', 'early', 'home', 'late', 'local', 'retired'].sort(),
  )
  for (const v of adults) {
    const job = jobOf(v),
      days = WEEK.slice(0, 5).map((date) => work(v, date))
    for (const day of days) expect(day).toEqual(days[0])
    expect(days[0].length).toBe(
      job === 'local' ? 2 : ['commuter', 'early', 'late'].includes(job) ? 1 : 0,
    )
    expect(work(v, SUNDAY)).toEqual([])
    if (job !== 'local') expect(work(v, SATURDAY)).toEqual([])
  }
  // The early shift is out before the others, the late one comes home at night.
  const from = (job: string) =>
    adults.filter((v) => jobOf(v) === job).map((v) => work(v, MONDAY)[0])
  expect(Math.max(...from('early').map((t) => t.from))).toBeLessThan(6)
  expect(Math.min(...from('late').map((t) => t.to))).toBeGreaterThanOrEqual(22)
  // Those who work in the village are home for lunch.
  for (const v of adults.filter((v) => jobOf(v) === 'local'))
    expect(tripAt(work(v, MONDAY), 13)).toBeNull()
})

test('children are at school on school days only', () => {
  expect(children.length).toBeGreaterThan(50)
  for (const v of children) {
    expect(jobOf(v)).toBe('pupil')
    const [school] = work(v, MONDAY)
    expect(school.from).toBeLessThanOrEqual(7.75)
    expect(school.to).toBeGreaterThanOrEqual(13)
    expect(work(v, SATURDAY)).toEqual([])
    // In the summer holidays
    expect(work(v, dateOf('2026-08-05'))).toEqual([])
  }
  const long = children.filter((v) => work(v, MONDAY)[0].to > 15).length
  expect(long / children.length).toBeGreaterThan(0.25)
  expect(long / children.length).toBeLessThan(0.55)
})

test('the dog is walked several times a day, by those who live with it', () => {
  let withDog = 0,
    steady = 0
  for (let door = 0; door < DOORS; door++) {
    const { dog } = householdOf(door)
    for (const date of WEEK) {
      const rounds = plansOf(door, date)
        .flat()
        .filter(({ why }) => why === 'dog')
      if (dog === null) expect(rounds).toEqual([])
      else {
        expect(rounds.length).toBeGreaterThanOrEqual(2)
        expect(rounds.length).toBeLessThanOrEqual(4)
      }
    }
    if (dog === null) continue
    withDog++
    // The morning round is at about the same time on every working day.
    const mornings = WEEK.slice(0, 5).map(
      (date) =>
        plansOf(door, date)
          .flat()
          .filter(({ why }) => why === 'dog')
          .sort((a, b) => a.from - b.from)[0].from,
    )
    if (Math.max(...mornings) - Math.min(...mornings) < 0.35) steady++
  }
  expect(withDog).toBeGreaterThan(100)
  expect(steady / withDog).toBeGreaterThan(0.9)
})

test('on Sundays nobody shops after the morning, in the week many do', () => {
  const shops = (date: number) =>
    everybody.flatMap((v) =>
      planOf(v, date).filter(({ why }) => why === 'shop'),
    )
  for (const { to } of shops(SUNDAY)) expect(to).toBeLessThan(11)
  expect(shops(SUNDAY).length).toBeGreaterThan(20)
  expect(shops(WEDNESDAY).length).toBeGreaterThan(80)
  for (const { to } of shops(WEDNESDAY)) expect(to).toBeLessThanOrEqual(19.75)
  expect(
    children.some((v) => planOf(v, SATURDAY).some((t) => t.why === 'shop')),
  ).toBe(false)
})

test('by day many are away, in the evening few and at night nobody', () => {
  const away = (time: string) =>
    everybody.filter((v) => isAway(v, dayOf(new Date(`2026-07-08T${time}Z`))))
      .length / everybody.length
  expect(away('03:00')).toBe(0)
  expect(away('10:00')).toBeGreaterThan(0.5)
  expect(away('19:00')).toBeLessThan(0.25)
  expect(away('23:30')).toBe(0)
})

test('on the way to work and back people are seen, in between they are not', () => {
  const v = adults.find((v) => jobOf(v) === 'commuter')!,
    [trip] = work(v, MONDAY)
  expect(legOf(trip, trip.from + 0.1)).toBe('out')
  expect(legOf(trip, trip.from + 3)).toBe('away')
  expect(legOf(trip, trip.to - 0.1)).toBe('back')
  expect(doorOf(v.id)).toBeLessThan(DOORS)
  const walk = { why: 'walk' as const, from: 10, to: 11 }
  expect(legOf(walk, 10.2)).toBe('out')
  expect(legOf(walk, 10.8)).toBe('back')
})

test('some take the train to work, and some to the town for a few hours', () => {
  const rides = (date: number) =>
      adults.flatMap((v) => planOf(v, date).filter(({ rail }) => rail)),
    monday = rides(MONDAY)
  for (const why of ['work', 'shop'] as const)
    expect(monday.filter((t) => t.why === why).length).toBeGreaterThan(5)
  expect(rides(SUNDAY)).toEqual([])
  expect(children.some((v) => planOf(v, MONDAY).some(({ rail }) => rail))).toBe(
    false,
  )
  // In the town nobody sees them.
  const trip = monday.find((t) => t.why === 'shop')!
  expect(legOf(trip, trip.from + 0.1)).toBe('out')
  expect(legOf(trip, (trip.from + trip.to) / 2)).toBe('away')
  expect(legOf(trip, trip.to - 0.1)).toBe('back')
})
