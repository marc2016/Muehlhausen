import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { newGame, readGame } from '../play/game'
import { Album, caption, MOST } from './album'
import { type Catch, CATCHES } from './catches'
import { type Food, FOODS } from '../play/pantry'
import { Fuses, frameOf, sparklerLight, torchLight } from './effects'
import { tipOf } from './look'
import { heldOf, type Held, numberOf } from './held'
import {
  beepEvery,
  castAt,
  DEVICES,
  Gear,
  type GearSeen,
  RANGE,
  type Surroundings,
} from './gear'

let stored: Map<string, string>
let room: number
beforeEach(() => {
  stored = new Map()
  room = Infinity
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > room) throw new DOMException('full')
      stored.set(key, value)
    },
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const man = { x: 100, y: 100, side: 2 as const }
/** A village with water from x = 130 on. */
const village = (more: Partial<Surroundings> = {}) => ({
  say: vi.fn(),
  sound: vi.fn(),
  water: (x: number) => x > 130,
  find: () => Infinity,
  insect: () => null as Catch | null,
  winter: () => false,
  snowy: () => false,
  keep: vi.fn(),
  photograph: vi.fn(),
  halt: vi.fn(),
  work: () => ({ label: 'Graben', run: vi.fn() }),
  saw: { label: () => 'Fällen', cut: () => true, release: vi.fn() },
  holding: () => false,
  buried: () => false,
  bait: () => false,
  lure: () => ({ what: 'minnow' as Catch, near: false }),
  release: vi.fn(),
  eat: vi.fn(),
  rockets: () => 3,
  launch: vi.fn(),
  ride: vi.fn(),
  bouquet: () => [],
  toy: (kind: 'duck' | 'boat' | 'lantern') =>
    ({ duck: 3, boat: 10, lantern: 2 })[kind],
  float: vi.fn(),
  rise: vi.fn(),
  football: vi.fn(),
  push: vi.fn(),
  snow: () => true,
  toss: vi.fn(),
  hungry: () => false,
  feed: vi.fn(),
  lucky: () => false,
  ...more,
})
const run = (gear: Gear, seconds: number, at = man, free = true) => {
  for (let t = 0; t < seconds; t += 0.05) gear.update(0.05, at, free)
}

test('the torch stays on with another device in hand', () => {
  const gear = new Gear(village())
  expect(gear.label(false)).toBeNull()
  expect(gear.label(true)).toBe('Licht an')
  gear.use(man)
  gear.take('rod')
  expect(gear.seen).toEqual({ held: 4, lamp: true })
  gear.take(null)
  expect(gear.label(true)).toBeNull()
  expect(gear.seen).toEqual({ lamp: true })
})

test('putting away empties the hand and ends what was in use', () => {
  const gear = new Gear(village())
  gear.use(man)
  gear.putAway()
  expect(gear.seen).toBeUndefined()
  gear.take('torch')
  gear.use(man)
  gear.take('sparkler')
  gear.use(man)
  gear.putAway()
  expect(gear.on).toBe(false)
  expect(gear.held).toBeNull()
  // The torch is not what was in hand.
  expect(gear.seen).toEqual({ lamp: true })
})

test('a sparkler burns down, and goes out in a vehicle', () => {
  const gear = new Gear(village())
  gear.take('sparkler')
  gear.use(man)
  run(gear, 29)
  expect(gear.on).toBe(true)
  run(gear, 2)
  expect(gear.on).toBe(false)
  gear.use(man)
  run(gear, 0.1, man, false)
  expect(gear.on).toBe(false)
})

test('an umbrella stays open until it is closed or in the way', () => {
  const gear = new Gear(village())
  gear.take('umbrella')
  expect(gear.label(false)).toBe('Aufspannen')
  gear.use(man)
  run(gear, 60, { ...man, x: 200 })
  expect(gear.label(false)).toBe('Zuklappen')
  expect(gear.seen).toEqual({ held: DEVICES.indexOf('umbrella'), on: true })
  gear.use(man)
  expect(gear.on).toBe(false)
  gear.use(man)
  run(gear, 0.1, man, false)
  expect(gear.on).toBe(false)
})

test('the float lands in the water in front, or nowhere', () => {
  const { water } = village()
  expect(castAt(water, man)!.x).toBeGreaterThan(130)
  expect(castAt(water, { ...man, side: 1 })).toBeNull()
  const around = village(),
    gear = new Gear(around)
  gear.take('rod')
  gear.use({ ...man, side: 1 })
  expect(gear.on).toBe(false)
  expect(around.say).toHaveBeenCalledOnce()
})

test('a fish is caught only while it bites', () => {
  const around = village(),
    gear = new Gear(around, () => 0)
  gear.take('rod')
  gear.use(man)
  run(gear, 1)
  gear.use(man)
  expect(around.keep).not.toHaveBeenCalled()

  gear.use(man)
  run(gear, 3.1)
  expect(gear.label(false)).toBe('Anziehen!')
  gear.use(man)
  expect(around.keep).toHaveBeenCalledWith('minnow')
  expect(around.release).toHaveBeenLastCalledWith(false)
  expect(around.release).toHaveBeenCalledWith(true)

  gear.use(man)
  run(gear, 5)
  expect(gear.biting).toBe(false)
  expect(gear.on).toBe(true)
  run(gear, 0.1, { ...man, x: 110 })
  expect(gear.on).toBe(false)
})

test('the detector beeps faster closer to a find and is silent far away', () => {
  let far = 400
  const around = village({ find: () => far }),
    gear = new Gear(around)
  gear.take('detector')
  gear.use(man)
  const beeps = () => {
    const heard = vi.mocked(around.sound).mockClear()
    run(gear, 6)
    return heard.mock.calls.length
  }
  const slow = beeps()
  far = 40
  const fast = beeps()
  expect(slow).toBeGreaterThan(3)
  expect(fast).toBeGreaterThan(slow * 3)
  far = RANGE + 1
  expect(beepEvery(far)).toBe(Infinity)
  expect(beeps()).toBe(0)
  expect(around.say).toHaveBeenCalledOnce()
})

test('the net catches what is near, and in winter the game explains', () => {
  const around = village({ insect: () => 'brimstone' }),
    gear = new Gear(around)
  gear.take('net')
  gear.use(man)
  gear.use(man)
  expect(around.keep).toHaveBeenCalledExactlyOnceWith('brimstone')
  run(gear, 0.5)
  expect(gear.on).toBe(false)

  const cold = village({ winter: () => true }),
    other = new Gear(cold)
  other.take('net')
  other.use(man)
  expect(cold.keep).not.toHaveBeenCalled()
  expect(cold.say).toHaveBeenCalledOnce()
})

test('the binoculars look only so far', () => {
  const gear = new Gear(village())
  gear.take('binoculars')
  gear.use(man)
  for (let i = 0; i < 100; i++) gear.look(1, 1, 0.1)
  expect(Math.hypot(gear.gaze.x, gear.gaze.y)).toBeCloseTo(400)
  gear.use(man)
  expect(gear.gaze).toEqual({ x: 0, y: 0 })
})

test('the frame of the camera is always in view', () => {
  const view = { x: 0, y: 0, w: 195, h: 420 }
  for (const side of [0, 1, 2, 3] as const) {
    const part = frameOf({ x: 97, y: 210, side, step: 0 }, view)
    expect(part.x).toBeGreaterThan(0)
    expect(part.x + part.w).toBeLessThan(195)
  }
})

test('every picture of a catch has rows of the same width', () => {
  for (const { pixels, name } of Object.values(CATCHES))
    expect(new Set(pixels.map((row) => row.length)).size, name).toBe(1)
})

test('a saved game keeps the device and what was caught, but no nonsense', () => {
  const game = { ...newGame(), device: null, catches: { trout: 2 } }
  expect(readGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
  expect(
    readGame({ ...newGame(), device: 'hammer', catches: { trout: -1, x: 3 } }),
  ).toEqual({ ...newGame(), catches: {} })
  expect(readGame(newGame())).toEqual(newGame())
})

const photo = (at: number) => ({
  at,
  text: 'Pferd',
  src: `data:image/jpeg;base64,${'A'.repeat(100)}`,
})

test('the album keeps the newest pictures, each account its own', () => {
  const album = new Album(7)
  for (let i = 0; i < MOST + 5; i++) expect(album.add(photo(i))).toBe(true)
  expect(new Album(7).photos).toHaveLength(MOST)
  expect(new Album(7).photos[0].at).toBe(MOST + 4)
  expect(new Album(null).photos).toEqual([])
  album.remove(album.photos[0])
  expect(new Album(7).photos[0].at).toBe(MOST + 3)
})

test('old pictures give way when the browser is full', () => {
  const album = new Album(null)
  album.add(photo(1))
  album.add(photo(2))
  room = 400
  expect(album.add(photo(3))).toBe(true)
  expect(new Album(null).photos.map(({ at }) => at)).toEqual([3, 2])
  room = 0
  expect(album.add(photo(4))).toBe(false)
  expect(album.photos[0].at).toBe(4)
})

test('a caption names the animals once and the street', () => {
  expect(
    caption(
      ['horse021false', 'horse110true', 'person3', 'doe21false'],
      'Hellweg',
    ),
  ).toBe('Pferd, Reh, Hellweg')
  expect(caption([], 'Hellweg')).toBe('Hellweg')
})

test('the whistle stops the traffic each time it is blown', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('whistle')
  gear.use(man)
  // Nothing more happens while it still sounds.
  gear.use(man)
  expect(around.halt).toHaveBeenCalledTimes(1)
  expect(gear.seen).toEqual({ held: 8, on: true })
  run(gear, 1)
  expect(gear.on).toBe(false)
  gear.use(man)
  expect(around.halt).toHaveBeenCalledTimes(2)
})

test('the shovel works once per swing', () => {
  const run = vi.fn(),
    gear = new Gear(village({ work: () => ({ label: 'Graben', run }) }))
  gear.take('shovel')
  expect(gear.label(false)).toBe('Graben')
  gear.use(man)
  gear.use(man)
  expect(run).toHaveBeenCalledTimes(1)
  for (let t = 0; t < 0.5; t += 0.05) gear.update(0.05, man, true)
  gear.use(man)
  expect(run).toHaveBeenCalledTimes(2)
})

test('on a lucky day fish bite sooner, and there is no boot', () => {
  const fish = (luck: boolean) => {
    const keep = vi.fn(),
      gear = new Gear(village({ lucky: () => luck, keep }), () => 0.95)
    gear.take('rod')
    gear.use({ ...man, side: 2 })
    let seconds = 0
    for (; !gear.biting; seconds += 0.05) gear.update(0.05, man, true)
    gear.use(man)
    return { seconds, what: keep.mock.calls[0][0] }
  }
  const lucky = fish(true),
    other = fish(false)
  expect(lucky.seconds).toBeLessThan(other.seconds * 0.6)
  expect([lucky.what, other.what]).toEqual(['minnow', 'boot'])
})

test('with a worm fish bite in less than half the time', () => {
  const wait = (bait: boolean) => {
    const gear = new Gear(village({ bait: () => bait }), () => 0.5)
    gear.take('rod')
    gear.use({ ...man, side: 2 })
    let seconds = 0
    for (; !gear.biting; seconds += 0.05) gear.update(0.05, man, true)
    return seconds
  }
  expect(wait(true)).toBeLessThan(wait(false) / 2)
})

test('the detector tells once of what is buried', () => {
  const around = village({ find: () => 5, buried: () => true }),
    gear = new Gear(around)
  gear.take('detector')
  gear.use(man)
  run(gear, 2)
  expect(around.say).toHaveBeenCalledTimes(1)
})

test('food is eaten after some bites, unless the player gets into a car', () => {
  const eat = vi.fn(),
    gear = new Gear(village({ eat }))
  gear.take('apples')
  expect(gear.label(false)).toBe('Essen')
  gear.use(man)
  run(gear, 1)
  expect(gear.on).toBe(true)
  run(gear, 0.1, man, false)
  run(gear, 2)
  expect(eat).not.toHaveBeenCalled()
  gear.use(man)
  gear.use(man)
  run(gear, 5)
  expect(eat).toHaveBeenCalledExactlyOnceWith('apples')
  gear.take('milk')
  expect(gear.label(false)).toBe('Trinken')
})

test('a carved pumpkin shines until it is blown out', () => {
  const gear = new Gear(village())
  gear.take('pumpkins')
  gear.use(man)
  run(gear, 100)
  expect(sparklerLight({ ...man, step: 0 }, gear.seen!, 0)).toHaveLength(1)
  gear.use(man)
  expect(sparklerLight({ ...man, step: 0 }, gear.seen!, 0)).toHaveLength(0)
})

test.each([0, 1, 2, 3] as const)(
  'the beam of the torch begins at its lens, seen from side %i',
  (side) => {
    const walker = { ...man, side, step: 0 },
      beam = (...rest: [boolean, boolean?, number?]) =>
        torchLight(walker, ...rest).find(({ angle }) => angle !== undefined)!
    for (const child of [false, true]) {
      const [dx, dy] = tipOf('torch', side, child)
      expect(beam(true, child)).toMatchObject({ x: man.x + dx, y: man.y + dy })
      expect(beam(true, child, 5).y).toBe(man.y + dy - 5)
    }
    // With something else in hand it is not where the torch would be.
    expect(beam(false).x).not.toBe(beam(true).x)
  },
)

test('messages name everything in hand by its own number', () => {
  const all: Held[] = [
      ...DEVICES,
      'pumpkins',
      ...(Object.keys(FOODS) as Food[]),
    ],
    numbers = all.map(numberOf)
  expect(numbers.map(heldOf)).toEqual(all)
  // The server takes no more.
  expect(Math.max(...numbers)).toBeLessThan(1000)
  expect([-1, 49, 999, undefined].map(heldOf)).toEqual(Array(4).fill(undefined))
})

test('feed is not eaten, but given to a deer that is there', () => {
  let near = false
  const around = { ...village(), hungry: () => near },
    gear = new Gear(around)
  gear.take('feed')
  expect(gear.label(false)).toBe('Locken')
  near = true
  expect(gear.label(false)).toBe('Füttern')
  gear.use(man)
  gear.use(man)
  run(gear, 2)
  expect(around.feed).toHaveBeenCalledTimes(1)
  expect(around.eat).not.toHaveBeenCalled()
  expect(gear.on).toBe(false)
  expect(gear.held).toBe('feed')
})

test('a rocket flies when its fuse has burned down, but not from a vehicle', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('rocket')
  expect(gear.label(false)).toBe('Abfeuern (3)')
  gear.use(man)
  gear.use(man)
  run(gear, 0.5)
  expect(gear.seen).toEqual({ held: DEVICES.indexOf('rocket'), on: true })
  expect(around.launch).not.toHaveBeenCalled()
  run(gear, 0.5)
  expect(around.launch).toHaveBeenCalledTimes(1)
  expect(gear.on).toBe(false)
  gear.use(man)
  run(gear, 1, man, false)
  expect(around.launch).toHaveBeenCalledTimes(1)
})

test('without rockets there is nothing to light', () => {
  const around = village({ rockets: () => 0 }),
    gear = new Gear(around)
  gear.take('rocket')
  gear.use(man)
  expect(gear.on).toBe(false)
  expect(around.say).toHaveBeenCalledTimes(1)
})

test('the rocket of another player is seen when their fuse is out', () => {
  const fuses = new Fuses(),
    held = DEVICES.indexOf('rocket'),
    now = (gear?: GearSeen) => fuses.out(new Map([[7, { gear }]]))
  expect(now({ held })).toEqual([])
  expect(now({ held, on: true })).toEqual([])
  expect(now({ held })).toEqual([7])
  expect(now({ held })).toEqual([])
  // Getting into a car puts it out.
  now({ held, on: true })
  expect(now()).toEqual([])
  expect(now({ held })).toEqual([])
})

test('skateboard and skates ride off, and nothing stays in use', () => {
  const ride = vi.fn(),
    gear = new Gear(village({ ride }))
  gear.take('skateboard')
  expect(gear.label(false)).toBe('Aufsteigen')
  gear.use(man)
  gear.take('skates')
  expect(gear.label(false)).toBe('Anziehen')
  gear.use(man)
  expect(ride.mock.calls).toEqual([['skateboard'], ['skates']])
  expect(gear.on).toBe(false)
})

test('the saw runs while its button is held, and after a click until it is through', () => {
  let holding = true,
    left = 1
  const saw = {
      label: () => 'Fällen',
      cut: vi.fn((seconds: number) => (left -= seconds) > 0),
      release: vi.fn(),
    },
    gear = new Gear(village({ saw, holding: () => holding }))
  gear.take('saw')
  expect(gear.label(false)).toBe('Fällen')
  gear.use(man)
  run(gear, 3)
  expect(gear.on).toBe(true)
  holding = false
  run(gear, 0.05)
  expect(gear.on).toBe(false)
  expect(saw.release).toHaveBeenCalledOnce()
  left = 1
  gear.use(man)
  run(gear, 0.9)
  expect(gear.on).toBe(true)
  run(gear, 0.2)
  expect(gear.on).toBe(false)
})

test('a paper boat goes on the water, and others see which one is in hand', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('boat')
  expect(gear.label(false)).toBe('Ins Wasser setzen')
  expect(gear.seen).toEqual({ held: numberOf('boat'), toy: 10 })
  gear.use(man)
  expect(around.float).toHaveBeenCalledWith('boat', man)
  gear.take('duck')
  expect(gear.seen!.toy).toBe(3)
})

test('the snow shovel works as long as its button is held', () => {
  let holding = true
  const push = vi.fn(),
    gear = new Gear(village({ push, holding: () => holding }))
  gear.take('scoop')
  expect(gear.label(false)).toBe('Schippen')
  expect(gear.drag).toBe(1)
  gear.use(man)
  expect(push).toHaveBeenLastCalledWith('scoop', true)
  run(gear, 3)
  expect(gear.on).toBe(true)
  expect(gear.drag).toBeLessThan(1)
  expect(push).toHaveBeenLastCalledWith('scoop', false)
  holding = false
  run(gear, 0.5)
  expect(gear.on).toBe(false)
  expect(gear.seen).toEqual({ held: 21 })
})

test('a lantern is lit first and then rises', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('lantern')
  expect(gear.label(false)).toBe('Anzünden')
  gear.use(man)
  expect(gear.label(false)).toBe('Steigen lassen')
  expect(gear.seen).toEqual({ held: numberOf('lantern'), on: true, toy: 2 })
  run(gear, 60)
  expect(around.rise).not.toHaveBeenCalled()
  gear.use(man)
  expect(around.rise).toHaveBeenCalledExactlyOnceWith(man)
  expect(gear.label(false)).toBe('Anzünden')
})

test('a lit lantern that is put away does not rise', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('lantern')
  gear.use(man)
  gear.take('torch')
  expect(gear.on).toBe(false)
  expect(around.rise).not.toHaveBeenCalled()
})

test('a snowball is formed first and then thrown', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('snowball')
  expect(gear.label(false)).toBe('Formen')
  gear.use(man)
  expect(gear.label(false)).toBe('Werfen')
  expect(gear.seen).toEqual({ held: numberOf('snowball'), on: true })
  run(gear, 60)
  expect(around.toss).not.toHaveBeenCalled()
  gear.use(man)
  expect(around.toss).toHaveBeenCalledOnce()
  expect(gear.label(false)).toBe('Formen')
})

test('whoever presses too early throws as soon as the snowball is formed', () => {
  const around = village(),
    gear = new Gear(around)
  gear.take('snowball')
  gear.use(man)
  gear.use(man)
  expect(around.toss).not.toHaveBeenCalled()
  run(gear, 1)
  expect(around.toss).toHaveBeenCalledOnce()
  // One that is put away is not thrown later.
  gear.use(man)
  gear.use(man)
  gear.take('torch')
  gear.take('snowball')
  run(gear, 1)
  expect(around.toss).toHaveBeenCalledOnce()
})

test('without snow there is no snowball', () => {
  const around = village({ snow: () => false }),
    gear = new Gear(around)
  gear.take('snowball')
  gear.use(man)
  expect(gear.on).toBe(false)
  expect(around.say).toHaveBeenCalledOnce()
})

test('empty hands and a torch that is off can reach into the snow', () => {
  const gear = new Gear(village())
  expect(gear.bare).toBe(true)
  gear.use(man)
  expect(gear.bare).toBe(false)
  gear.take('camera')
  expect(gear.bare).toBe(false)
  gear.take(null)
  expect(gear.bare).toBe(true)
})
