import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { footway } from '../map/footway'
import { GameMap, M, type World } from '../map/map'
import { png } from '../map/png'
import { fits } from '../map/player'
import { notesOf } from '../sound/tunes'
import { AHEAD, dateOf, type FeastName, feastAt, FEASTS } from './feasts'
import { Guest, Party } from './party'
import { behind, layoutOf, postsOf, seatsOf, solidsOf } from './sites'
import { FEAST_TUNES } from './tunes'

const DAY = 864e5,
  world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World,
  map = new GameMap(
    world,
    {
      land: new Uint8ClampedArray(0),
      edges: png('public/map/edges.png'),
      walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
      heights: new Uint8ClampedArray(0),
    },
    'sommer',
  ),
  on = (time: string) => feastAt(new Date(`${time}Z`)),
  day = (name: FeastName, year: number) =>
    new Date(FEASTS.find((f) => f.name === name)!.day(year))
      .toISOString()
      .slice(0, 10)

test('knows on which days the feasts are', () => {
  expect(day('knut', 2027)).toBe('2027-01-09')
  expect(day('easterFire', 2027)).toBe('2027-03-27')
  expect(day('may', 2027)).toBe('2027-04-30')
  expect(day('barbecue', 2027)).toBe('2027-06-19')
  expect(day('summer', 2027)).toBe('2027-08-14')
  // The fourth Sunday of Advent is the 20th, and in 2033 Christmas Day is one.
  expect(day('christmas', 2026)).toBe('2026-12-12')
  expect(day('christmas', 2033)).toBe('2033-12-10')
})

test('has one feast at a time, with days between them', () => {
  for (let year = 2026; year < 2060; year++)
    FEASTS.slice(1).forEach((feast, i) => {
      const before = FEASTS[i]
      expect(feast.day(year)).toBeGreaterThan(
        before.day(year) + (before.days + 1) * DAY,
      )
    })
})

test('announces a feast, puts it up, opens it and takes it down', () => {
  expect(on('2026-12-26T12:00')?.feast).toBeUndefined()
  expect(AHEAD).toBe(14)
  expect(on('2027-01-01T12:00')).toMatchObject({
    feast: { name: 'knut' },
    built: false,
    today: false,
  })
  expect(on('2027-01-09T09:00')).toMatchObject({
    built: true,
    open: false,
    today: true,
  })
  expect(on('2027-01-09T16:00')).toMatchObject({ built: true, open: true })
  expect(on('2027-01-09T21:30')).toMatchObject({ built: true, open: false })
  expect(on('2027-01-09T23:30')).toBeNull()
  // Between two days it stays up, and after midnight it is taken down.
  expect(on('2027-08-15T02:00')).toMatchObject({ built: true, open: false })
  expect(on('2027-08-15T15:00')?.open).toBe(true)
  expect(on('2027-05-01T01:00')).toMatchObject({ built: true, open: false })
  expect(on('2027-05-01T03:00')).toBeNull()
})

test('says the date in words', () => {
  expect(dateOf(on('2027-01-05T12:00')!)).toEqual([
    'Samstag, 9. Januar',
    '16 bis 21 Uhr',
  ])
  expect(dateOf(on('2027-08-10T12:00')!)).toEqual([
    '14. und 15. August',
    '14 bis 22 Uhr',
  ])
})

test.each(FEASTS.map(({ name }) => name))(
  'has room for everything at %s',
  (name) => {
    const pieces = layoutOf(name)
    for (const piece of pieces)
      for (const { left, right, top, bottom } of solidsOf(piece))
        for (let y = top; y <= bottom; y += 4)
          for (let x = left; x <= right; x += 4)
            expect(
              map.blocked(x, y),
              `${piece.kind} at ${x / M}, ${y / M}`,
            ).toBe(false)
    map.setStands(pieces.flatMap(solidsOf), pieces.flatMap(seatsOf))
    for (const post of pieces.flatMap(postsOf)) {
      const at = post.doing === 'sit' ? behind(post) : post
      expect(
        fits(map, at.x, at.y),
        `${post.doing} at ${at.x / M}, ${at.y / M}`,
      ).toBe(true)
      // A seat lies where nobody can walk; see `bench.ts`.
      if (post.doing === 'sit') expect(fits(map, post.x, post.y)).toBe(false)
    }
    // Everybody gets everywhere on foot.
    const gates = pieces.flatMap(postsOf).map((post) => Party.steps(post)[0])
    for (const gate of gates)
      expect(
        footway(map, gates[0], [gate], 40_000),
        `${gate.x / M}, ${gate.y / M}`,
      ).not.toBeNull()
    map.setStands([], [])
  },
)

const all = { x: 0, y: 0, w: 1e5, h: 1e5 },
  far = { x: 0, y: 0 },
  free = () => false
function party(time: string) {
  const ground = map
  ground.setStands([], [])
  let seed = 7
  const it = new Party(
    ground,
    [{ x: 178 * M, y: 661 * M }],
    () => {
      throw new Error('nothing is drawn here')
    },
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  )
  return {
    it,
    ground,
    step: (at = time, n = 1, man = far) => {
      for (let i = 0; i < n; i++) {
        it.update(0.1, on(at), all, man, free)
        for (const who of it.people)
          who.update(0.1, { ...man, side: 0, step: 0 })
      }
    },
  }
}

test('guests are there while it is open and go home afterwards', () => {
  const { it, step, ground } = party('2027-06-19T15:00')
  step()
  const guests = it.people.filter((who) => who instanceof Guest)
  expect(guests.length).toBeGreaterThan(6)
  const posts = guests.map((who) => who.post)
  expect(new Set(posts).size).toBe(posts.length)
  // They change their places, and nobody ends up inside of a table.
  step(undefined, 900)
  expect(guests.some((who, i) => who.post !== posts[i])).toBe(true)
  for (const who of guests)
    if (who.there && !who.sits && who.post!.doing !== 'hop')
      expect(fits(ground, who.x, who.y)).toBe(true)
  step('2027-06-19T22:30', 900)
  expect(it.people).toEqual([])
})

test('the player buys only while it is open, and never stands in a stall', () => {
  const { it, step, ground } = party('2027-06-19T09:00'),
    grill = layoutOf('barbecue').find(({ kind }) => kind === 'grill')!,
    inside = { x: grill.x, y: grill.y - 4 },
    before = { x: grill.x, y: grill.y + 8 }
  step(undefined, 1, inside)
  expect(ground.blocked(inside.x, inside.y)).toBe(false)
  step()
  expect(ground.blocked(inside.x, inside.y)).toBe(true)
  expect(it.stallAt(before)).toBeNull()
  step('2027-06-19T15:00')
  expect(it.stallAt(before)).toBe('grill')
  // When it is taken down, the way is free again.
  it.update(0.1, null, all, far, free)
  expect(ground.blocked(inside.x, inside.y)).toBe(false)
})

test('the tunes keep their beats', () => {
  for (const { beats, parts } of Object.values(FEAST_TUNES))
    for (const { chords, melody } of Object.values(parts)) {
      expect(melody.length).toBe(chords.length)
      for (const bar of melody)
        expect(
          bar.split(/\s+/).reduce((sum, note) => sum + +note.split(':')[1], 0),
          bar,
        ).toBe(beats)
    }
  for (const tune of Object.values(FEAST_TUNES))
    expect(notesOf(tune).long).toBeGreaterThan(10)
})

test('two days of a feast are in the same month', () => {
  for (const { day, days } of FEASTS)
    for (let year = 2026; year < 2060; year++)
      expect(new Date(day(year)).getUTCDate() + days - 1).toBeLessThanOrEqual(
        31,
      )
})
