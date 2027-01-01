import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { beforeEach, expect, test, vi } from 'vitest'

import { Crafts } from '../crafts/crews'
import { fireBrigade } from '../jobs/fire'
import { Jobs } from '../jobs/jobs'
import type { Village } from '../jobs/places'
import { police } from '../jobs/police'
import { repairs } from '../jobs/repairs'
import { type Helpers, Troubles } from '../jobs/troubles'
import { Lane } from '../map/deliveries'
import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import type { Walker } from '../map/player'
import { grey, png } from '../map/png'
import { round } from '../map/round'
import type { TextureStore } from '../map/textures'
import { homes } from '../play/spots'
import { Fleet } from '../vehicles/fleet'
import { Traffic } from '../vehicles/traffic'
import { CREWS, HelpCall } from './help'
import { NEAR } from './sweeper'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  }),
  net = corners(map),
  doors = homes(map),
  lane = new Lane(map, round(map), 10.4, 14)

/** The real village, in which something has happened for everybody. */
function village(seed: number) {
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    traffic = new Traffic(map, fleet, net, vi.fn(), () => 0.4),
    crafts = new Crafts(map, lane, () => 0.5),
    man: Walker = { x: 7000, y: 5500, side: 0, step: 0 },
    said: string[] = [],
    say = (text: string) => said.push(text),
    pay = vi.fn(() => 2),
    earn = vi.fn(() => 10),
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    around: Village = {
      map,
      man,
      doors,
      vehicles: fleet.vehicles,
      walking: () => !fleet.ridden,
      free: (x, y) => !map.blocked(x, y) && map.edge(1, x, y) > 4,
      sound: () => {},
      say,
      random,
    }
  const drives = { kind: null as 'fire' | null },
    jobs = new Jobs({
      man,
      driven: () => drives.kind,
      walking: () => !drives.kind,
      lead: () => {},
      pay: earn,
      say,
    }),
    troubles = new Troubles(
      around,
      { fire: fireBrigade, police, craft: (v) => repairs(v, () => crafts) },
      () => jobs,
    )
  jobs.add(troubles.first('fire', fireBrigade(around)))
  let time = 0
  const calls = Object.fromEntries(
      CREWS.map((crew) => [
        crew.name,
        new HelpCall(crew, {
          map,
          fleet,
          traffic,
          troubles,
          pay,
          say,
          now: () => time,
          random: () => 0.4,
        }),
      ]),
    ) as Record<Helpers, HelpCall>,
    view = () => ({ x: man.x - 130, y: man.y - 220, w: 260, h: 440 }),
    run = (seconds: number, until: () => boolean = () => false) => {
      for (let t = 0; t < seconds && !until(); t += 1 / 30) {
        time += 1 / 30
        vi.advanceTimersByTime(1000 / 30)
        fleet.tick(1 / 30)
        traffic.update(1 / 30, man, [], view(), 0)
        for (const call of Object.values(calls))
          call.update(1 / 30, man, view())
        jobs.update(1 / 30)
        troubles.update(1 / 30, () => true)
      }
    },
    /** Puts the player a few metres beside what has happened. */
    visit = (name: Helpers) => {
      const { at } = troubles.open(name)!
      Object.assign(man, { x: at.x + 9 * M, y: at.y + 9 * M })
      run(0.1)
    }
  run(9)
  return {
    ...{ fleet, traffic, crafts, man, said, pay, earn, jobs, drives },
    ...{ troubles, calls, run, visit },
  }
}

beforeEach(() => {
  // Traffic lights go by the clock.
  vi.useFakeTimers({ now: 0, toFake: ['Date', 'performance'] })
  return () => vi.useRealTimers()
})

test('something happens for everybody, and it can only be called from nearby', () => {
  const { calls, man, visit, run, troubles } = village(5)
  for (const call of Object.values(calls)) {
    expect(call.offer().job).not.toBeNull()
    expect(call.offer().near).toBe(false)
    expect(call.take()).toBe(false)
  }
  visit('fire')
  expect(calls.fire.offer().near).toBe(true)
  man.x = troubles.open('fire')!.at.x + NEAR + M
  run(0.1)
  expect(calls.fire.take()).toBe(false)
})

const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
test.each(
  seeds.flatMap((seed) =>
    (['fire', 'police', 'craft'] as const).map((name) => [name, seed] as const),
  ),
)('the %s comes, does the work and drives on (%i)', (name, seed) => {
  const { calls, visit, run, troubles, pay, said, fleet, crafts, man } =
      village(seed * 991),
    call = calls[name]
  visit(name)
  const job = troubles.open(name)!
  expect(call.take(), job.id).toBe(true)
  run(200, () => call.current?.phase === 'walks')
  expect(call.current?.phase, `${job.id} ${said}`).toBe('walks')
  expect(call.items()).toHaveLength(1)
  run(120, () => call.current === null)
  expect(call.current, `${job.id} ${said}`).toBeNull()
  expect(pay, `${job.id} ${said}`).toHaveBeenCalledTimes(1)
  expect(said.at(-1)).toContain('+2 Taler')
  expect(troubles.open(name)).toBeNull()
  expect(crafts.own.size).toBe(name === 'craft' ? 0 : crafts.own.size)
  expect(man.lift).toBeUndefined()
  // Something else happens, and the vehicle gets back to its place.
  man.x += 400 * M
  run(40)
  expect(troubles.open(name)).not.toBeNull()
  expect(fleet.vehicles.some((v) => v.blue)).toBe(false)
  expect(fleet.hired.size).toBe(0)
})

test('whoever calls them off gets nothing, and the place stays', () => {
  const { calls, visit, run, troubles, pay, fleet } = village(5)
  visit('fire')
  const job = troubles.open('fire')
  calls.fire.take()
  run(5.2)
  expect(calls.fire.vehicle?.blue).toBe(true)
  expect(calls.fire.cancel()).toBe(true)
  run(20)
  expect(calls.fire.current).toBeNull()
  expect(fleet.hired.size).toBe(0)
  expect(troubles.open('fire')).toBe(job)
  expect(pay).not.toHaveBeenCalled()
})

test('the player can do it alone, with what has happened offered first', () => {
  const { calls, visit, run, troubles, jobs, drives, pay, earn, man } =
      village(5),
    job = troubles.open('fire')!
  visit('fire')
  calls.fire.take()
  drives.kind = 'fire'
  // Whoever has called is offered something else.
  run(0.1)
  expect(jobs.offer).not.toBe(job)
  calls.fire.cancel()
  jobs.offer = null
  drives.kind = null
  run(0.1)
  drives.kind = 'fire'
  run(0.1)
  expect(jobs.offer).toBe(job)
  jobs.accept()
  drives.kind = null
  run(0.1)
  expect(calls.fire.offer().job).toBeNull()
  expect(troubles.shown).not.toContain(job)
  Object.assign(man, job.at)
  run(0.1)
  expect(jobs.deed).toBeDefined()
  jobs.cancel()
  run(1)
  expect(troubles.open('fire')).toBeNull()
  expect(pay).not.toHaveBeenCalled()
  expect(earn).not.toHaveBeenCalled()
})
