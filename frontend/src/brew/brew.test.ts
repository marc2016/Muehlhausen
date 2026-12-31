import { readFileSync } from 'node:fs'

import { beforeEach, expect, test, vi } from 'vitest'

import type { World } from '../map/map'
import { Brewery, shelfOf } from '../map/brewery'
import { fits, type Walker } from '../map/player'
import { Marks } from '../marks/marks'
import { type Game, newGame, readGame } from '../play/game'
import { balance, sell } from '../play/goods'
import { mergeGames } from '../play/merge'
import { FOODS } from '../play/pantry'
import {
  BEER_NAMES,
  drink,
  FERMENTS,
  fill,
  lacks,
  needs,
  SITES,
  span,
  tap,
  unfit,
} from './beer'
import { Brewing } from './brewing'
import { Gathering, MOST } from './gather'
import { Kettle, MOMENT, RIGHT } from './kettle'

vi.mock('../camp/food', () => ({ foodIcon: () => undefined }))
vi.mock('../play/things', () => ({ picture: () => undefined }))
let dialog: ((what: { id: number }) => void) | undefined
vi.mock('./panel', () => ({
  chooseBeer: (_: Game, __: string, brew: typeof dialog) => {
    dialog = brew
    return () => {}
  },
  chooseCask: (_: Game, __: string, ___: number, brew: typeof dialog) => {
    dialog = brew
    return () => {}
  },
  kettlePanel: () => ({ holding: false, show() {}, remove() {} }),
}))

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
const all = {
  barley: 9,
  wheat: 9,
  darkMalt: 20,
  hops: 9,
  water: 9,
}
let game: Game, now: number, said: string[], man: Walker
beforeEach(() => {
  game = newGame()
  now = 1e12
  said = []
  man = { x: 0, y: 0, side: 0, step: 0 }
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
  return () => vi.unstubAllGlobals()
})

test('a beer needs its ingredients, twice as many in the brewery', () => {
  expect(lacks('lager', 'camp')).toEqual([
    '1 Gerste',
    '1 Hopfen',
    '1 Quellwasser',
  ])
  expect(needs('darkBeer', 'barn')).toEqual([
    '2 Röstmalz',
    '4 Hopfen',
    '2 Quellwasser',
  ])
  expect(fill(game, 'lager', 'camp', 2, now)).toBeNull()
  game.pantry = { ...all }
  for (const beer of BEER_NAMES) expect(lacks(beer, 'barn', all)).toEqual([])
  expect(fill(game, 'lager', 'camp', 2, now)!.count).toBe(4)
  expect(game.pantry).toMatchObject({ barley: 8, hops: 8, water: 8, wheat: 9 })
  // There is room for one cask at the camp and for three in the brewery.
  expect(fill(game, 'lager', 'camp', 2, now + 1)).toBeNull()
  for (const n of [1, 2, 3])
    expect(fill(game, 'maltBeer', 'barn', 0, now + n)!.count).toBe(6)
  expect(fill(game, 'wheatBeer', 'barn', 0, now + 4)).toBeNull()
})

test('beer ferments for three hours, also in a saved game', () => {
  game.pantry = { ...all }
  const { id } = fill(game, 'darkBeer', 'camp', 1, now)!
  game = readGame(JSON.parse(JSON.stringify(game)))!
  expect(tap(game, id, now + FERMENTS - 1)).toBeNull()
  expect(tap(game, id, now + FERMENTS)!.beer).toBe('darkBeer')
  expect(game.pantry!.darkBeer).toBe(3)
  expect(tap(game, id, now + FERMENTS)).toBeNull()
  expect(
    readGame({ ...game, brews: [{ id: 1, beer: 'wine' }] } as never)!.brews ??
      [],
  ).toEqual([])
})

test('casks of two devices are put together, and a tapped one stays gone', () => {
  game.pantry = { ...all }
  const old = fill(game, 'lager', 'barn', 2, now)!,
    copy = () => structuredClone(game),
    base = copy(),
    phone = copy(),
    computer = copy()
  tap(phone, old.id, now + FERMENTS)
  const fresh = fill(computer, 'maltBeer', 'barn', 2, now + 5)!
  expect(mergeGames({ base, mine: phone, theirs: computer }).brews).toEqual([
    fresh,
  ])
  expect(mergeGames({ base, mine: computer, theirs: phone }).brews).toEqual([
    fresh,
  ])
  expect(
    mergeGames({ base, mine: phone, theirs: computer }).pantry!.lager,
  ).toBe(old.count)
})

test('nobody drives for five minutes after a beer, except after malt beer', () => {
  drink(game, 'maltBeer', now)
  expect(unfit(game, now)).toBe(0)
  drink(game, 'lager', now)
  expect(span(unfit(game, now + 1000))).toBe('5 Minuten')
  expect(unfit(game, now + 5 * 60_000)).toBe(0)
  // The clock was put back by a year.
  expect(unfit(game, now - 3e10)).toBe(0)
  expect(span(FERMENTS - 60_000)).toBe('2 Std. 59 Min.')
})

test('the shop pays for beer', () => {
  game.pantry = { lager: 1 }
  const before = balance(game)
  expect(sell(game, 'lager')).toBe(true)
  expect(sell(game, 'lager')).toBe(false)
  expect(balance(game)).toBe(before + 2)
})

/** Brews with a steady hand, or never touches the kettle. */
function brewed(hops: boolean, careful: boolean, late = false) {
  const kettle = new Kettle(hops)
  let held = false
  for (let t = 0; t < 40 && kettle.phase !== 'done'; t += 0.05) {
    const { mark, phase } = kettle
    if (phase === 'mash') {
      if (mark < RIGHT[0] + 0.05) held = careful
      if (mark > RIGHT[1] - 0.05) held = false
    } else
      held = careful && (late ? mark < 0.2 : mark > MOMENT[0] + 0.05) && t > 13
    kettle.update(0.05, held)
  }
  expect(kettle.phase).toBe('done')
  return kettle.grade
}
test('the steadier the heat and the better the moment, the more beer', () => {
  expect(brewed(true, true)).toBe(2)
  expect(brewed(false, true)).toBe(2)
  expect(brewed(true, true, true)).toBe(1)
  expect(brewed(true, false)).toBe(0)
})

test('brewing uses up nothing until the beer is in the cask', () => {
  game.pantry = { ...all }
  const brewing = new Brewing(
    {
      man,
      game: () => game,
      keep() {},
      say: (text) => said.push(text),
      sound() {},
      holding: () => false,
    },
    () => now,
  )
  brewing.start('lager', 'camp')
  brewing.update(0.1)
  expect(brewing.busy).toBe(true)
  man.x = 10
  brewing.update(0.1)
  expect(brewing.busy).toBe(false)
  expect(game.pantry).toEqual(all)
  brewing.start('lager', 'camp')
  for (let t = 0; t < 30; t += 0.05) brewing.update(0.05)
  expect(brewing.hasCask('camp')).toBe(true)
  expect(brewing.hasCask('barn')).toBe(false)
  expect(game.brews![0].count).toBe(SITES.camp.yields[0])
  brewing.choose('camp')
  expect(said.at(-1)).toMatch(/noch voll/)
  now += FERMENTS
  said = []
  brewing.update(0.1)
  brewing.update(0.1)
  expect(said).toEqual([
    'Dein Helles ist fertig! Das Fass steht an deinem Zelt.',
  ])
  brewing.casks('camp')
  dialog!(game.brews![0])
  expect(game.pantry!.lager).toBe(2)
})

const gathering = (season: 'sommer' | 'winter', marks = new Marks()) =>
  new Gathering(
    {
      map: {
        world: {
          things: [
            ['hop_pole', 10, 10],
            ['spring', 50, 50],
          ],
        } as never,
        cover: (x: number) => (x > 1000 ? 'wheat' : 'grass') as never,
      },
      man,
      marks,
      fields: { at: () => ({ soil: 'none' }) as never },
      season: () => season,
      game: () => game,
      keep() {},
      hold: (beer) => (game.device = beer),
      say: (text) => said.push(text),
      sound() {},
    },
    () => now,
  )
const labels = (g: Gathering) => g.deeds().map(({ label }) => label)

test('hops, water and corn are gathered, but not everything in winter', () => {
  const summer = gathering('sommer'),
    winter = gathering('winter')
  Object.assign(man, { x: 85, y: 85 })
  expect(labels(winter)).toEqual([])
  expect(labels(summer)).toEqual(['Hopfen pflücken'])
  summer.deeds()[0].run()
  expect(game.pantry).toEqual({ hops: 2 })
  // The pole needs some time.
  expect(labels(summer)).toEqual([])
  now += 5 * 60_000
  expect(labels(summer)).toEqual(['Hopfen pflücken'])
  Object.assign(man, { x: 400, y: 395 })
  for (let i = 0; i < 9 && labels(winter).length; i++) winter.deeds()[0].run()
  expect(game.pantry!.water).toBe(MOST)
  Object.assign(man, { x: 2000, y: 0 })
  expect(labels(winter)).toEqual([])
  summer.deeds()[0].run()
  expect(game.pantry).toMatchObject({ barley: 1, wheat: 1 })
  expect(labels(summer)).toEqual([])
  man.x += 20
  expect(labels(summer)).toEqual(['Ähren ernten'])
})

test('a beer that is put down can be taken once', () => {
  const marks = new Marks(),
    here = gathering('winter', marks)
  game.pantry = { wheatBeer: 1 }
  expect(here.inHand).toBeNull()
  game.device = 'wheatBeer'
  here.putDown()
  expect(game.pantry.wheatBeer).toBe(0)
  expect(game.device).toBeNull()
  expect(labels(here)).toEqual(['Nehmen'])
  now += 1000
  const [{ run }] = here.deeds()
  run()
  run()
  expect(game.pantry.wheatBeer).toBe(1)
  expect(marks.all().some(({ kind }) => kind === 'beer')).toBe(false)
  expect(labels(here)).toEqual([])
})

const brewery = new Brewery()
test('everything in the brewery can be reached, and nothing overlaps', () => {
  const seen = new Set<string>(),
    spots = new Set<string | null>(),
    next = [[brewery.door, brewery.h - 2]]
  while (next.length) {
    const [x, y] = next.pop()!,
      key = `${x},${y}`
    if (seen.has(key) || !fits(brewery, x, y)) continue
    seen.add(key)
    spots.add(brewery.reach(x, y))
    next.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2])
  }
  expect(spots).toEqual(new Set([null, 'vat', 'cellar', 'counter']))
  expect(brewery.reach(brewery.door, brewery.h - 1)).toBeNull()
  for (const a of brewery.stands) {
    expect(a.x + a.w).toBeLessThanOrEqual(brewery.w)
    for (const b of brewery.stands)
      if (a !== b)
        expect(
          a.x < b.x + b.w &&
            b.x < a.x + a.w &&
            a.y - a.d < b.y &&
            b.y - b.d < a.y,
        ).toBe(false)
  }
})

test('there is one brewery, and its counter is in reach of its door', () => {
  const barns = world.buildings.filter((b) => b.brewery)
  expect(barns).toHaveLength(1)
  const [b] = barns,
    door = { x: (b.x + b.door![0]) * 8, y: (b.y + b.h) * 8 + 6 },
    shelves = brewery.places.map((_, n) => shelfOf(b, n))
  for (const { x, y } of shelves) {
    // The server lets nobody change what is further away than 80 units.
    expect(Math.hypot(x - door.x, y - door.y)).toBeLessThan(70)
    // Nobody reaches it from outside.
    expect(Math.hypot(x - door.x, y - door.y)).toBeGreaterThan(18)
  }
  // The server takes closer ones for the same.
  for (let n = 1; n < shelves.length; n++)
    expect(shelves[n].x - shelves[n - 1].x).toBeGreaterThan(8)
  expect(world.things.filter(([kind]) => kind === 'hop_pole')).toHaveLength(3)
})

test('every beer has a name', () => {
  for (const beer of BEER_NAMES) expect(FOODS[beer]).toBeTruthy()
})
