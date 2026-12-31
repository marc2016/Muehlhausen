import { expect, test } from 'vitest'

import { Cat, Dog, Horse, Mouse } from '../map/animals'
import { Bird, Percher } from '../map/birds'
import { momentOf } from '../map/calendar'
import { type Creature, HEART } from '../map/creatures'
import { GameMap, M } from '../map/map'
import { Hen } from '../map/wildlife'
import { fall, jump, jumping, type Walker } from '../map/player'
import type { Vehicle } from '../vehicles/parked'
import { Ears, footOf, ground, streamAt } from './ears'
import type { Sound } from './sound'
import { melodyOf, notesOf, TUNES } from './tunes'

const summer = momentOf(new Date('2027-07-01T12:00Z'))

/** A map with one stream from north to south at x = 100 m, all of it grass. */
const map = {
  world: {
    streams: [
      [
        1,
        [
          [100, 0],
          [100, 200],
        ],
      ],
    ],
  },
  near: GameMap.prototype.near,
  paved: (x: number) => x - 80,
  walk: () => 9,
  dirt: () => 9,
  blocked: () => false,
  edge: () => 9,
} as unknown as GameMap

function listen(luck = 0.5) {
  const heard: string[] = [],
    engine: (string | null)[] = [],
    sound = {
      effect: (name: string) => heard.push(name),
      motor: (kind: string | null) => engine.push(kind),
      stream: () => {},
      rain: () => {},
    } as unknown as Sound
  return { heard, engine, ears: new Ears(sound, map, () => luck) }
}
const man = { x: 200, y: 200, side: 0 as const, step: 0 }

test.each(Object.entries(TUNES))('%s has whole bars', (_, tune) => {
  for (const { chords, melody } of Object.values(tune.parts)) {
    expect(melody).toHaveLength(chords.length)
    for (const bar of melody)
      expect(melodyOf(bar).reduce((sum, n) => sum + n.beats, 0)).toBe(
        tune.beats,
      )
  }
  const { notes, long } = notesOf(tune)
  expect(long).toBeGreaterThan(60)
  for (const { at, key } of notes) {
    expect(at).toBeLessThan(long)
    expect(key).toBeGreaterThanOrEqual(36)
    expect(key).toBeLessThanOrEqual(88)
  }
})

test('melodies start each bar on a note that fits the chord', () => {
  // C5 over F, for example; a clash here is most likely a slip of the pen.
  for (const tune of Object.values(TUNES)) {
    const { notes } = notesOf(tune)
    const clashes = notes.filter(
      (n) =>
        n.voice === tune.voice &&
        notes.some(
          (b) =>
            b.voice === 'bass' &&
            Math.abs(b.at - n.at) < 0.001 &&
            [1, 6].includes((n.key - b.key) % 12),
        ),
    )
    expect(clashes).toEqual([])
  }
})

test('the ground decides how steps sound', () => {
  expect(ground(map, 70, 0, false)).toBe('hard')
  expect(ground(map, 90, 0, false)).toBe('grass')
  expect(ground(map, 90, 0, true)).toBe('snow')
})

test('a stream is louder the closer it is', () => {
  const at = (metres: number) => streamAt(map, metres * M, 50 * M)
  expect(at(100)).toBe(1)
  expect(at(95)).toBeGreaterThan(at(90))
  expect(at(60)).toBe(0)
})

test('each foot is heard once', () => {
  const { heard, ears } = listen(),
    walker = { ...man }
  for (let i = 0; i < 60; i++) {
    walker.step += 8 / 60
    ears.update(1 / 60, walker, { driven: null, jumping: false }, [], summer)
  }
  expect(heard.filter((name) => name === 'grass')).toHaveLength(5)
  expect(footOf(man)).toBe(0)
})

test('an engine runs until the player gets out, and a crash is heard', () => {
  const { heard, engine, ears } = listen(),
    car = {
      kind: 'car',
      size: { speed: 260 },
      x: 0,
      y: 0,
      angle: 0,
      speed: 0,
    } as unknown as Vehicle,
    drive = (driven: Vehicle | null, speed = 0) => {
      car.speed = speed
      ears.update(1 / 60, man, { driven, jumping: false }, [], summer)
    }
  drive(car)
  drive(car, 200)
  drive(car, 195)
  expect(heard).toEqual(['carDoor'])
  drive(car, -48)
  expect(heard).toEqual(['carDoor', 'crash'])
  drive(null)
  expect(heard.at(-1)).toBe('carDoor')
  expect(engine.at(-1)).toBeNull()
  ears.horn(car)
  expect(heard.at(-1)).toBe('horn')
})

test('a dog near the player barks once for each word', () => {
  const { heard, ears } = listen(),
    dog = Object.assign(Object.create(Dog.prototype) as Creature, {
      x: 230,
      y: 200,
      gone: false,
      words: '',
    }),
    look = () =>
      ears.update(0.01, man, { driven: null, jumping: false }, [dog], summer)
  look()
  dog.words = 'Wuff!'
  look()
  look()
  expect(heard).toEqual(['bark'])
  dog.words = ''
  look()
  dog.x = 2000
  dog.words = 'Wuff!'
  look()
  expect(heard).toEqual(['bark'])
})

test.each([
  [Cat, 'meow'],
  [Horse, 'neigh'],
  [Mouse, 'squeak'],
])('a pet answers when it is petted: %#', (Kind, voice) => {
  const { heard, ears } = listen(),
    pet = Object.assign(Object.create(Kind.prototype) as Creature, {
      x: 210,
      y: 200,
      gone: false,
      words: '',
    }),
    look = () =>
      ears.update(1e-9, man, { driven: null, jumping: false }, [pet], summer)
  look()
  pet.words = HEART
  look()
  look()

  expect(heard).toEqual([voice])
})

test('ravens caw, an owl hoots and the rooster crows', () => {
  const call = (Kind: { prototype: object }, traits: object, words: string) => {
    const { heard, ears } = listen(0),
      one = Object.assign(Object.create(Kind.prototype) as Creature, {
        x: 210,
        y: 200,
        gone: false,
        words,
        ...traits,
      })
    ears.update(1e-9, man, { driven: null, jumping: false }, [one], summer)
    return heard
  }
  expect(call(Bird, { name: 'raven' }, '')).toEqual(['caw'])
  expect(call(Percher, { name: 'owl' }, 'Schuhu!')).toEqual(['hoot'])
  expect(call(Percher, { name: 'owl' }, '')).toEqual([])
  expect(call(Hen, { coat: 3 }, 'Kikeriki!')).toEqual(['crow'])
  expect(call(Hen, { coat: 0 }, '')).toEqual(['cluck'])
})

test('a train gets louder as it comes near, and whistles', () => {
  const loud: number[] = [],
    heard: string[] = [],
    ears = new Ears(
      {
        train: (volume: number) => loud.push(volume),
        effect: (name: string) => heard.push(name),
      } as unknown as Sound,
      map,
    ),
    at = (far: number, whistles: { x: number; y: number }[] = []) =>
      ears.rail({ near: () => ({ far, dx: far, pace: 1 }), whistles }, man)
  at(60 * M)
  at(30 * M)
  at(5 * M, [{ x: man.x + 5 * M, y: man.y }])
  expect(loud[0]).toBe(0)
  expect(loud[2]).toBeGreaterThan(loud[1])
  expect(heard).toEqual(['whistle'])
})

test('a jump is heard when it ends, not in the air', () => {
  const { heard, ears } = listen(),
    walker: Walker = { ...man }
  jump(walker)
  for (let i = 0; i < 60; i++) {
    if (jumping(walker)) expect(heard).toEqual([])
    fall(walker, 1 / 60)
    ears.update(1 / 60, walker, { driven: null, jumping: false }, [], summer)
  }
  expect(heard.filter((name) => name !== 'bird')).toEqual(['grass'])
})
