import { expect, test, vi } from 'vitest'

import type { GameMap } from '../map/map'
import { newGame, readGame } from '../play/game'
import { balance, PAY } from '../play/goods'
import { mergeGames } from '../play/merge'
import type { KindName } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { catInTree, fireBrigade, smallFire } from './fire'
import { type Job, Jobs } from './jobs'
import type { Village } from './places'
import { ambulances, firstAid, toHospital } from './rescue'
import { lostDog, lostPurse, loudMusic, police } from './police'

/** Meadows with a street eight metres wide from west to east, and trees beside it. */
function village() {
  let seed = 7
  const wide = (y: number) => Math.abs(y - 4000) - 32,
    man = { x: 8000, y: 4000, side: 0 as const, step: 0 },
    engine = { kind: 'fire', x: 8000, y: 4000, angle: 0, size: { length: 60 } },
    drives = { on: false },
    said: string[] = [],
    map = {
      world: {
        streets: {
          Hellweg: [
            [
              [0, 500],
              [2000, 500],
            ],
          ],
        },
        things: Array.from({ length: 500 }, (_, i) => ['tree', i * 4, 507]),
      },
      season: 'sommer',
      stage: () => undefined,
      blocked: () => false,
      edge: (_: number, _x: number, y: number) => wide(y),
    } as unknown as GameMap,
    around: Village = {
      map,
      man,
      doors: Array.from({ length: 16 }, (_, i) => ({
        x: i * 1000,
        y: 3800,
        street: 'Hellweg',
      })),
      vehicles: [engine as unknown as Vehicle],
      walking: () => !drives.on,
      free: () => true,
      sound: () => {},
      say: (text) => said.push(text),
      // Always the same numbers, so that a run says something about the next.
      random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    }
  return { around, man, engine, drives, said }
}

const job = (changes: Partial<Job> = {}): Job => ({
  id: 'one',
  title: 'Job',
  text: 'Tu was.',
  at: { x: 1, y: 2 },
  state: () => 'open',
  ...changes,
})

function work(next: () => Job | null) {
  let kind: KindName | null = null
  const lead = vi.fn(),
    pay = vi.fn(() => 10),
    say = vi.fn(),
    jobs = new Jobs({
      man: { x: 0, y: 0 },
      driven: () => kind,
      walking: () => !kind,
      lead,
      pay,
      say,
    })
  jobs.add({ name: 'fire', kinds: ['fire'], next })
  return {
    jobs,
    lead,
    pay,
    say,
    drive(what: KindName | null) {
      kind = what
      jobs.update(0.1)
    },
  }
}

test('a job is only offered in its vehicle and never begins by itself', () => {
  const { jobs, drive, lead } = work(() => job())
  drive('tractor')
  expect(jobs.offer).toBeNull()
  drive('fire')
  expect(jobs.offer?.title).toBe('Job')
  for (let i = 0; i < 2000; i++) jobs.update(0.1)
  expect(jobs.current).toBeNull()
  expect(lead).not.toHaveBeenCalled()
  drive(null)
  expect(jobs.offer).toBeNull()
})

test('a job goes on without the vehicle, leads on and is paid once', () => {
  let done = false
  const one = job({ state: () => (done ? 'done' : 'open') }),
    { jobs, drive, lead, pay } = work(() => one)
  drive('fire')
  jobs.accept()
  expect(lead).toHaveBeenLastCalledWith(one)
  drive(null)
  expect(jobs.current).toBe(one)
  one.at = { x: 5, y: 6 }
  jobs.update(0.1)
  expect(lead).toHaveBeenCalledTimes(2)
  done = true
  jobs.update(0.1)
  jobs.update(0.1)
  expect(pay).toHaveBeenCalledTimes(1)
  expect(lead).toHaveBeenLastCalledWith(null)
  expect(jobs.current).toBeNull()
  expect(jobs.shown).toEqual([one])
  for (let i = 0; i < 100; i++) jobs.update(0.1)
  expect(jobs.shown).toEqual([])
})

test.each(['cancelled', 'gone'])('a job that is %s is not paid', (how) => {
  let state: 'open' | 'gone' = 'open'
  const end = vi.fn(),
    { jobs, drive, lead, pay } = work(() => job({ state: () => state, end }))
  drive('fire')
  jobs.accept()
  if (how === 'gone') {
    state = 'gone'
    jobs.update(0.1)
  } else jobs.cancel()
  expect(pay).not.toHaveBeenCalled()
  expect(end).toHaveBeenCalledTimes(1)
  expect(lead).toHaveBeenLastCalledWith(null)
  expect(jobs.shown).toEqual([])
})

test('the cat is rescued with the ladder of an engine nearby', () => {
  const { around, man, engine, said } = village(),
    cat = catInTree(around, man)!
  expect(cat.deed!()).toBeUndefined()
  Object.assign(man, cat.at)
  cat.deed!()!.run()
  expect(said[0]).toContain('näher')
  expect(cat.deed!()!.label).toBe('Leiter anstellen')
  Object.assign(engine, { x: cat.at.x, y: 4000 })
  cat.deed!()!.run()
  cat.deed!()!.run()
  expect(cat.state()).toBe('open')
  for (let i = 0; i < 40; i++) cat.update!(0.1)
  expect(cat.state()).toBe('done')
})

test('a fire needs several splashes and the engine', () => {
  const { around, man, engine, said } = village(),
    fire = smallFire(around, man)!
  Object.assign(man, { x: fire.at.x - 50, y: fire.at.y })
  fire.deed!()!.run()
  expect(said[0]).toContain('Schlauch')
  Object.assign(engine, { x: fire.at.x, y: 4000 })
  let splashes = 0
  while (fire.state() === 'open' && splashes < 20) {
    fire.deed!()!.run()
    splashes++
    for (let i = 0; i < 15; i++) fire.update!(0.1)
  }
  expect(splashes).toBe(4)
})

test.each([
  ['dog', lostDog],
  ['purse', lostPurse],
])('a lost %s is picked up and brought to a door', (_, make) => {
  const { around, man, drives } = village(),
    lost = make(around, man)!,
    found = lost.at
  Object.assign(man, found)
  lost.deed!()!.run()
  expect(lost.at).not.toEqual(found)
  expect(lost.text).toContain('Hellweg')
  Object.assign(man, { x: lost.at.x, y: lost.at.y })
  drives.on = true
  lost.update!(0.1)
  expect(lost.state()).toBe('open')
  drives.on = false
  lost.update!(0.1)
  expect(lost.state()).toBe('done')
})

test('ringing the bell ends the loud music', () => {
  const { around, man } = village(),
    music = loudMusic(around, man)!
  expect(music.deed!()).toBeUndefined()
  Object.assign(man, music.at)
  music.deed!()!.run()
  expect(music.state()).toBe('done')
})

test('a patient is treated step by step with the ambulance nearby', () => {
  const { around, man, engine, said } = village(),
    job = firstAid(around, man)!
  Object.assign(engine, { kind: 'ambulance' })
  expect(job.deed!()).toBeUndefined()
  Object.assign(man, job.at)
  job.deed!()!.run()
  expect(said[0]).toContain('näher')
  // The doctor's car does as well.
  Object.assign(engine, { kind: 'doctor', x: job.at.x, y: 4000 })
  for (let step = 0; step < 3; step++) {
    expect(job.state()).toBe('open')
    job.deed!()!.run()
    for (let i = 0; i < 12; i++) job.update!(0.1)
  }
  expect(job.state()).toBe('done')
  expect(PAY.jobs[ambulances(around).name]).toBe(10)
})

test('a patient rides to the hospital, if it is near enough', () => {
  const { around, man, engine, said } = village(),
    { world } = around.map
  Object.assign(engine, { kind: 'ambulance' })
  const at = (x: number) =>
    Object.assign(world, { places: [{ name: 'Krankenhaus Unna', x, y: 480 }] })
  at(5000)
  expect(toHospital(around, man)).toBeNull()
  at(1900)
  const job = toHospital(around, man)!,
    found = { ...job.at }
  Object.assign(man, found)
  Object.assign(engine, { x: found.x, y: 4000 })
  for (let step = 0; step < 3; step++) {
    job.deed!()!.run()
    for (let i = 0; i < 12; i++) job.update!(0.1)
  }
  expect(job.at).not.toEqual(found)
  expect(job.text).toContain('Klinikum')
  expect(job.deed!()).toBeUndefined()
  // Whoever walks there has left the patient behind.
  Object.assign(man, { x: job.at.x, y: job.at.y + 40 })
  job.deed!()!.run()
  expect(said.at(-1)).toContain('näher')
  expect(job.state()).toBe('open')
  Object.assign(engine, { x: job.at.x, y: job.at.y + 100 })
  job.deed!()!.run()
  expect(job.state()).toBe('done')
})

test('jobs take turns, each with an id of its own', () => {
  const { around, man } = village()
  for (const [trade, kinds] of [
    [fireBrigade(around), 2],
    [police(around), 3],
  ] as const) {
    const all = Array.from({ length: kinds }, () => trade.next(man)!)
    expect(new Set(all.map(({ id }) => id.split('-')[0])).size).toBe(kinds)
    expect(new Set(all.map(({ id }) => id)).size).toBe(kinds)
    expect(PAY.jobs[trade.name]).toBe(10)
  }
})

test('jobs are paid, saved and put together', () => {
  const base = { ...newGame(), jobs: { fire: 1 } },
    mine = { ...base, jobs: { fire: 2 } },
    theirs = { ...base, jobs: { fire: 1, police: 1 } }
  expect(balance(base)).toBe(10)
  expect(mergeGames({ mine, theirs, base }).jobs).toEqual({
    fire: 2,
    police: 1,
  })
  expect(readGame({ ...base, jobs: { fire: 2, police: -1 } })!.jobs).toEqual({
    fire: 2,
  })
})
