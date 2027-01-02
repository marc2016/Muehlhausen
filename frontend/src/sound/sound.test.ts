import { expect, test } from 'vitest'

import { Cat, Dog, Horse, Mouse } from '../map/animals'
import { Bird, Percher } from '../map/birds'
import { momentOf } from '../map/calendar'
import { type Creature, HEART } from '../map/creatures'
import { GameMap, M } from '../map/map'
import { Hen } from '../map/wildlife'
import { fall, jump, jumping, type Walker } from '../map/player'
import { type KindName, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { Ears, footOf, ground, streamAt } from './ears'
import { shift } from './motor'
import { type Passing, type Sound, VOICES } from './sound'
import { Music } from './music'
import { TUNES } from './pieces'
import { melodyOf, notesOf, timeOfDay } from './tunes'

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
    engine: (string | null)[] = []
  let passing: Passing[] = []
  const sound = {
    effect: (name: string) => heard.push(name),
    motor: (kind: string | null) => engine.push(kind),
    passing: (list: Passing[]) => (passing = list),
    stream: () => {},
    rain: () => {},
  } as unknown as Sound
  return {
    heard,
    engine,
    passing: () => passing,
    ears: new Ears(sound, map, () => luck),
  }
}
const man = { x: 200, y: 200, side: 0 as const, step: 0 }

const PIECES = Object.entries(TUNES).flatMap(([season, times]) =>
  Object.entries(times).map(([time, tune]) => [season, time, tune] as const),
)

test.each(PIECES)('%s, %s has whole bars', (_season, _time, tune) => {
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
  for (const [, , tune] of PIECES) {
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

test('the clock decides which music is played', () => {
  expect(
    [
      '04:59',
      '05:00',
      '09:59',
      '10:00',
      '16:59',
      '17:00',
      '21:59',
      '22:00',
    ].map(timeOfDay),
  ).toEqual([
    'nacht',
    'morgen',
    'morgen',
    'tag',
    'tag',
    'abend',
    'abend',
    'nacht',
  ])
})

/** Stands in for the sound of a browser and notes when tones start. */
function player() {
  const starts: number[] = [],
    ramps: unknown[] = [],
    param = () => ({
      value: 0,
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
      linearRampToValueAtTime: (to: number, at: number) => ramps.push([to, at]),
    }),
    node = () => ({
      gain: param(),
      frequency: param(),
      delayTime: param(),
      connect: (to: unknown) => to,
      disconnect() {},
      start: (at: number) => starts.push(at),
      stop() {},
    }),
    ctx = {
      currentTime: 0,
      createGain: node,
      createDelay: node,
      createOscillator: node,
      createBiquadFilter: node,
    }
  const music = new Music(
    ctx as unknown as BaseAudioContext,
    {} as unknown as AudioNode,
  )
  const run = (
    until: number,
    ...mood: Parameters<InstanceType<typeof Music>['update']>
  ) => {
    for (; ctx.currentTime < until; ctx.currentTime += 0.15)
      music.update(...mood)
  }
  return { starts, ramps, run }
}

test('a piece fades and the next one begins when the time of day changes', () => {
  const { starts, ramps, run } = player()
  run(40, 'winter', 'abend')
  run(44.6, 'winter', 'nacht')
  expect(
    ramps.some(([to, at]: any) => to === 0 && at > 43.9 && at < 44.3),
  ).toBe(true)
  const before = starts.length
  run(60, 'winter', 'nacht')
  const night = starts.slice(before)
  // The calm piece has far fewer notes than the one for the evening.
  expect(night.length).toBeGreaterThan(20)
  expect(Math.min(...night)).toBeGreaterThan(44)
  expect(ramps.filter(([to]: any) => to === 1)).toEqual([])
})

test('a piece is not cut off at once where days are short', () => {
  const { ramps, run } = player()
  run(10, 'sommer', 'tag')
  const before = ramps.length
  run(12, 'sommer', 'abend')
  run(14, 'sommer', 'tag')
  // Only the tones themselves end; nothing fades for four seconds.
  expect(
    ramps.slice(before).filter(([to, at]: any) => to === 0 && at > 18),
  ).toEqual([])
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
  expect(heard).toEqual(['carDoor', 'start'])
  expect(engine).toEqual([])
  // The engine runs once the starter has turned.
  for (let i = 0; i < 40; i++) drive(car, 195)
  expect(engine.at(-1)).toBe('car')
  drive(car, -48)
  expect(heard).toEqual(['carDoor', 'start', 'crash'])
  drive(null)
  expect(heard.slice(-2)).toEqual(['carDoor', 'stop'])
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
    at = (far: number, steam?: boolean, stands?: boolean) => {
      const here = { x: man.x + far, y: man.y }
      ears.rail(
        {
          near: () => ({ far, dx: far, pace: 1 }),
          whistles: steam === undefined ? [] : [{ ...here, steam }],
          puffs: steam ? [here] : [],
          brakes: stands === undefined ? [] : [{ ...here, stands }],
        },
        man,
      )
    }
  at(60 * M)
  at(30 * M)
  at(5 * M, false)
  expect(loud[0]).toBe(0)
  expect(loud[2]).toBeGreaterThan(loud[1])
  expect(heard).toEqual(['whistle'])
  at(5 * M, true)
  expect(heard.slice(1)).toEqual(['puff', 'steam'])
  at(5 * M, undefined, false)
  at(5 * M, undefined, true)
  at(80 * M, undefined, true)
  expect(heard.slice(3)).toEqual(['brakes', 'air'])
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

/** Drives with these speeds and directions, one for each picture. */
function ride(
  kind: KindName,
  way: { speed: number; angle?: number }[],
  { x = 0, along = false, rain = 0 } = {},
) {
  const { heard, engine, ears } = listen(),
    v = { kind, size: KINDS[kind].size, x, y: 0, angle: 0, speed: 0 }
  for (const { speed, angle = 0 } of way) {
    Object.assign(v, { speed, angle })
    ears.update(
      1 / 60,
      man,
      { driven: v as Vehicle, jumping: false, along },
      [],
      summer,
      { rain, puddle: () => false },
    )
  }
  return { heard: heard.filter((name) => name !== 'bird'), engine }
}
const times = (
  n: number,
  of: (i: number) => { speed: number; angle?: number },
) => Array.from({ length: n }, (_, i) => of(i))

test('the engine falls back with every gear and does not hunt between two', () => {
  let gear = 0,
    before = 0
  const falls: number[] = []
  for (let pace = 0; pace <= 1; pace += 0.01) {
    const now = shift(5, gear, pace)
    if (now.gear > gear) falls.push(before - now.turns)
    else expect(now.turns).toBeGreaterThanOrEqual(before)
    ;({ gear } = now)
    before = now.turns
  }
  expect(falls).toHaveLength(4)
  for (const fall of falls) expect(fall).toBeGreaterThan(0.2)
  expect(shift(5, 2, 0.39).gear).toBe(2)
  expect(shift(5, 2, 0.3).gear).toBe(1)
  expect(shift(5, 4, 0)).toEqual({ gear: 0, turns: 0 })
})

test('a large engine has another starter, and a bicycle has none', () => {
  const start = (kind: KindName, along = false) =>
    ride(kind, [{ speed: 0 }], { along }).heard
  expect(start('bus')).toEqual(['carDoor', 'bigStart'])
  expect(start('parcelVan')).toEqual(['carDoor', 'start'])
  expect(start('bicycle')).toEqual(['mount'])
  expect(start('policeHelicopter')).toEqual(['carDoor'])
  // Beside somebody else the engine runs already.
  expect(start('car', true)).toEqual(['carDoor'])
})

test('tyres squeal in a fast bend on the street, not on grass or when slow', () => {
  const bend = (speed: number, x = 0) =>
    ride(
      'car',
      [
        ...times(1, () => ({ speed })),
        ...times(20, (i) => ({ speed, angle: i * 0.05 })),
      ],
      { x },
    ).heard.includes('squeal')
  expect(bend(180)).toBe(true)
  expect(bend(60)).toBe(false)
  expect(bend(180, 90)).toBe(false)
})

test('boats have no tyres and no doors', () => {
  const bend = (kind: KindName) =>
    ride(kind, [
      ...times(1, () => ({ speed: 170 })),
      ...times(20, (i) => ({ speed: 170, angle: i * 0.05 })),
    ]).heard
  expect(bend('motorboat')).toEqual(['mount', 'bigStart'])
  expect(bend('sailboat')).toEqual(['mount'])
})

test('a bus lets off air when it stops and warns when it goes backwards', () => {
  expect(
    ride(
      'bus',
      times(30, (i) => ({ speed: Math.max(0, 100 - i * 5) })),
    ).heard,
  ).toEqual(['carDoor', 'bigStart', 'air'])
  const back = ride(
    'bus',
    times(60, () => ({ speed: -20 })),
  ).heard
  expect(back.filter((name) => name === 'reverse')).toHaveLength(2)
  expect(
    ride(
      'car',
      times(60, () => ({ speed: -20 })),
    ).heard,
  ).not.toContain('reverse')
})

test('the nearest vehicles of others are heard from their side', () => {
  const { ears, heard, passing } = listen(),
    at = (metres: number, kind: KindName = 'car') => ({
      who: {},
      kind,
      x: man.x + metres * M,
      y: man.y,
      speed: 80,
    }),
    cars = [at(-20), at(5), at(10), at(-8), at(15), at(60)],
    rotor = at(60, 'policeHelicopter')
  ears.traffic([...cars, rotor, at(1, 'bicycle')], [], man)
  expect(passing()).toHaveLength(VOICES)
  expect(passing().map(({ who }) => who)).toEqual(
    [cars[1], cars[3], cars[2], cars[4]].map(({ who }) => who),
  )
  expect(passing()[0].pan).toBeGreaterThan(0)
  expect(passing()[1].pan).toBeLessThan(0)
  ears.traffic([rotor], [at(5), at(60)], man)
  expect(passing()).toHaveLength(1)
  expect(heard).toEqual(['horn'])
})

test('a bus nearby lets off air at its stop', () => {
  const { ears, heard } = listen(),
    bus = { who: {}, kind: 'bus' as const, x: man.x, y: man.y }
  for (const speed of [80, 20, 0, 0]) ears.traffic([{ ...bus, speed }], [], man)
  expect(heard).toEqual(['air'])
})
