import { expect, test } from 'vitest'

import { Cat, Cow, Deer, Dog, Frog, homes, Horse, Mouse } from './animals'
import { type Car, HEART } from './creatures'
import { Life } from './life'
import { footway, search } from './footway'
import { FAIR } from './greetings'
import { corners, Passer } from './passers'
import { GameMap, M, type Thing, type World } from './map'
import type { Walker } from './player'
import { Scout } from './scout'

const SIZE = 96

/**
 * A meadow with a stream from y = 80 to 84 and a street along y = 20, eight
 * metres wide with a pavement of three metres on both sides.
 */
function village(changes: Partial<World> = {}, cover = 'meadow') {
  const picture = (value: (x: number, y: number) => number[]) => {
    const bytes = value(0, 0).length,
      data = new Uint8ClampedArray(SIZE * SIZE * bytes)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        data.set(
          value(x + 0.5, y + 0.5).map((d) => 128 + d * 20),
          (y * SIZE + x) * bytes,
        )
    return data
  }
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: [cover],
      buildings: [],
      things: [],
      barriers: [],
      rails: [],
      railBridges: [],
      mainRoads: [],
      throughRoads: [],
      streets: {
        Mühlenweg: [
          [
            [5, 20],
            [90, 20],
          ],
        ],
      },
      zebras: [],
      lights: [],
      drains: [],
      streams: [],
      pitches: [],
      goals: [],
      places: [],
      ...changes,
    },
    {
      land: new Uint8ClampedArray(SIZE * SIZE * 4),
      edges: picture((_x, y) => [
        Math.abs(y - 82) - 2,
        Math.abs(y - 20) - 4,
        6,
        0,
      ]),
      walks: picture((_x, y) => [Math.abs(y - 20) - 7]),
      heights: new Uint8ClampedArray((SIZE / 4 + 1) ** 2 * 4),
    },
  )
}

const house = {
  x: 30,
  y: 30,
  w: 10,
  h: 8,
  form: 'haus',
  wall: 'rot',
  roof: 'rot',
  shape: 'gabled',
  ridge: 'side',
  floors: 1,
}
const at = (x: number, y: number): Walker => ({
  x: x * M,
  y: y * M,
  side: 0,
  step: 0,
})
const nobody = at(-500, -500)

/** Always the same numbers, so that a failure can be repeated. */
function numbers(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function pass(
  one: { update(seconds: number, man: Walker): void },
  seconds: number,
  man = nobody,
  check = () => {},
) {
  for (let i = 0; i < seconds * 30; i++) {
    one.update(1 / 30, man)
    check()
  }
}

const fence: [number, number][] = Array.from({ length: 30 }, (_, i) => [
  20 + i * 1.5,
  40,
])

test('a herd lives beside a pasture fence and stays on its meadow', () => {
  const map = village({ barriers: [['pasture', fence]] })
  const herd = homes(map).flatMap((home) =>
    home.make(numbers()).filter((c) => c instanceof Cow),
  )

  expect(herd.length).toBeGreaterThan(2)
  for (const cow of herd) {
    const start = { x: cow.x, y: cow.y },
      north = cow.y < 40 * M
    let far = 0
    pass(cow, 120, nobody, () => {
      expect(map.blocked(cow.x, cow.y)).toBe(false)
      expect(cow.y < 40 * M).toBe(north)
      far = Math.max(far, cow.distance(start))
    })
    expect(far).toBeGreaterThan(M)
  }
})

test('there are no cows without a meadow', () => {
  const map = village({ barriers: [['pasture', fence]] }, 'wheat')

  expect(
    homes(map)
      .flatMap((home) => home.make(numbers()))
      .some((c) => c instanceof Cow),
  ).toBe(false)
})

test('a dog runs to the player and barks', () => {
  const dog = new Dog(village(), numbers(), at(40, 50), 0),
    man = at(46, 50)
  pass(dog, 0.1, man)
  expect(dog.words).toBe('Wuff!')
  pass(dog, 3, man)

  expect(dog.distance(man)).toBeLessThan(3 * M)
})

test('a dog stays behind its fence', () => {
  const map = village({
      barriers: [
        [
          'fence',
          [
            [43, 35],
            [43, 65],
          ],
        ],
      ],
    }),
    dog = new Dog(map, numbers(), at(40, 50), 0)
  pass(dog, 5, at(46, 50))

  expect(dog.x).toBeLessThan(43 * M)
})

test('a cat runs away from the player', () => {
  const cat = new Cat(village(), numbers(), at(40, 50), 0),
    man = at(42, 50)
  pass(cat, 1, man)

  expect(cat.distance(man)).toBeGreaterThan(4 * M)
})

test('pets live at houses and stay off the street', () => {
  const buildings = Array.from({ length: 20 }, (_, i) => ({
      ...house,
      x: 4 + (i % 7) * 12,
      y: 30 + Math.floor(i / 7) * 14,
      w: 6,
      h: 5,
    })),
    map = village({ buildings }),
    pets = homes(map)
      .flatMap((home) => home.make(numbers()))
      .filter((c) => c instanceof Dog || c instanceof Cat)

  expect(pets.length).toBeGreaterThan(1)
  for (const pet of pets)
    pass(pet, 60, nobody, () =>
      expect(map.edge(1, pet.x, pet.y)).toBeGreaterThan(0),
    )
})

test('a frog lives at the water and jumps in when the player comes', () => {
  const map = village(),
    all = homes(map).flatMap((home) => home.make(numbers())),
    frog = all.find((c) => c instanceof Frog)!
  expect(frog).toBeDefined()
  pass(frog, 60, nobody, () =>
    expect(map.edge(0, frog.x, frog.y)).toBeLessThan(15),
  )
  expect(frog.gone).toBe(false)

  pass(frog, 3, { ...at(0, 0), x: frog.x + 8, y: frog.y })
  expect(frog.gone).toBe(true)
  expect(map.edge(0, frog.x, frog.y)).toBeLessThan(0)
})

/** Someone on the only street, which has a house beside it. */
function passer(things: Thing[] = []) {
  const map = village({ buildings: [house], things }),
    [from, to] = corners(map)
  return { map, one: new Passer(map, numbers(), from, to, 0) }
}

test('a passer-by keeps to the pavement and turns back at a dead end', () => {
  const { map, one } = passer()
  let east = 0
  pass(one, 60, nobody, () => {
    east = Math.max(east, one.x)
    // Only at the ends of the street it is crossed.
    if (one.x > 12 * M && one.x < 83 * M)
      expect(map.edge(1, one.x, one.y)).toBeGreaterThan(0)
  })

  expect(east).toBeGreaterThan(80 * M)
  expect(one.x).toBeLessThan(80 * M)
})

test('a passer-by gets past a lamp', () => {
  const { one } = passer([['street_lamp', 40, 26]])
  pass(one, 20)

  expect(one.x).toBeGreaterThan(45 * M)
})

test('passers-by dress for the season and the weather', () => {
  const { map } = passer(),
    [from, to] = corners(map),
    air = { ...FAIR },
    many = Array.from(
      { length: 40 },
      (_, i) => new Passer(map, numbers((i + 1) * 7919), from, to, i % 7, air),
    ),
    looks = () => many.map((p) => p.look()),
    under = () => looks().filter((l) => /open|blown/.test(l)).length
  const summer = looks()
  expect(under()).toBe(0)
  air.season = 'winter'
  looks().forEach((look, i) => expect(look).not.toBe(summer[i]))

  // One after the other opens an umbrella, but not everybody has one.
  Object.assign(air, { season: 'sommer', rain: 0.15 })
  const few = under()
  air.rain = 0.7
  expect(few).toBeGreaterThan(0)
  expect(under()).toBeGreaterThan(few)
  expect(under()).toBeLessThan(40)
  air.storm = 1
  expect(looks().some((l) => l.includes('blown'))).toBe(true)
  air.rain = air.storm = 0
  expect(looks()).toEqual(summer)

  // Who leaves the house in the rain may wear a raincoat, and keeps it on.
  const wet = { ...FAIR, rain: 0.7 },
    coats = Array.from(
      { length: 40 },
      (_, i) => new Passer(map, numbers((i + 1) * 7919), from, to, 0, wet),
    ).filter((p) => p.look().includes('true'))
  expect(coats.length).toBeGreaterThan(4)
  wet.rain = 0
  expect(coats[0].look()).toContain('true')
})

test('in a storm people hurry', () => {
  const way = (storm: number) => {
    const { map } = passer(),
      [from, to] = corners(map),
      one = new Passer(map, numbers(), from, to, 0, { ...FAIR, storm }),
      x = one.x
    pass(one, 5)
    return one.x - x
  }
  expect(way(1)).toBeGreaterThan(way(0) * 1.5)
})

test('a passer-by greets once and walks on', () => {
  const { one } = passer(),
    man = at(20, 27)
  while (!one.words) one.update(1 / 30, man)
  const x = one.x
  pass(one, 2, man)
  expect(one.words).not.toBe('')
  expect(one.x).toBe(x)
  expect(one.side).toBe(2)

  pass(one, 4, man)
  expect(one.words).toBe('')
  expect(one.x).toBeGreaterThan(x + M)
})

/** Lets everything live around a player who stands still, on a small screen. */
function live(
  map: GameMap,
  seconds: number,
  x: number,
  y: number,
  seed?: number,
) {
  const life = new Life(map, map, numbers(seed)),
    man = at(x, y),
    view = { x: (x - 10) * M, y: (y - 10) * M, w: 20 * M, h: 20 * M },
    seen = new Set<object>(),
    young = new Set<object>(),
    inside = (c: { x: number; y: number }) =>
      Math.abs(c.x - man.x) < 10 * M && Math.abs(c.y - man.y) < 10 * M
  let popped = 0
  for (let i = 0; i < seconds * 30; i++) {
    life.update(1 / 30, man, view)
    const people = life.creatures.filter((c) => c instanceof Passer)
    for (const one of people) {
      if (i && !seen.has(one) && inside(one)) popped++
      seen.add(one)
      if (one.kid !== null) young.add(one)
    }
  }
  return { life, man, people: seen.size, kids: young.size, popped }
}

/** A street with houses all along it. */
function street() {
  const buildings = [0, 1, 2, 3, 4].map((i) => ({ ...house, x: 4 + i * 18 })),
    streets = {
      Mühlenweg: [
        Array.from({ length: 18 }, (_, i): [number, number] => [5 + i * 5, 20]),
      ],
    }
  return village({ buildings, streets })
}

test('people come to a street with houses and never appear in view', () => {
  const { people, popped } = live(street(), 60, 45, 60)

  expect(people).toBeGreaterThan(2)
  expect(popped).toBe(0)
})

test('nobody walks where there are no houses', () => {
  expect(live(village(), 20, 45, 30).people).toBe(0)
})

test('the player cannot stand in a cow', () => {
  const map = village({ barriers: [['pasture', fence]] }),
    { life, man } = live(map, 1, 41, 58),
    herd = life.creatures.filter((c) => c instanceof Cow)
  man.x = herd[0].x + 2
  man.y = herd[0].y
  life.update(1 / 30, man, { x: 0, y: 0, w: 96 * M, h: 96 * M })

  expect(herd[0].distance(man)).toBeGreaterThan(herd[0].girth - 1)
})

test('a cow does not push the player out of a helicopter above it', () => {
  const map = village({ barriers: [['pasture', fence]] }),
    { life, man } = live(map, 1, 41, 58),
    cow = life.creatures.find((c) => c instanceof Cow)!,
    above = { x: cow.x + 2, y: cow.y }
  Object.assign(man, above)
  const view = { x: 0, y: 0, w: 96 * M, h: 96 * M }
  life.update(1 / 30, man, view, null, false)

  expect(man).toMatchObject(above)
})

/** Drives a car to the east for some seconds, whoever is in the way. */
function driveAt(
  one: { x: number; y: number },
  creature: { update(s: number, man: Walker, car: Car): void },
) {
  const car: Car = {
      x: one.x - 120,
      y: one.y + 2,
      angle: 0,
      speed: 150,
      size: { length: 42, width: 19 },
    },
    hits: number[] = []
  for (let i = 0; i < 60; i++) {
    car.x += car.speed / 30
    creature.update(1 / 30, { ...nobody, x: car.x, y: car.y }, car)
    if (
      Math.abs(one.x - car.x) < car.size.length / 2 &&
      Math.abs(one.y - car.y) < car.size.width / 2
    )
      hits.push(i)
  }
  return hits
}

test('a passer-by leaps out of the way of a car and complains', () => {
  const { one } = passer()
  pass(one, 5)

  expect(driveAt(one, one)).toEqual([])
  expect(one.words).not.toBe('')
})

test('a cow, a dog and a cat get out of the way of a car', () => {
  const map = village()
  for (const Kind of [Cow, Dog, Cat, Horse, Mouse]) {
    const one = new Kind(map, numbers(), at(40, 55), 0)
    expect(driveAt(one, one)).toEqual([])
  }
})

test('a car stops in front of a cow that cannot get away', () => {
  const map = village({ barriers: [['pasture', fence]] }),
    { life, man } = live(map, 1, 41, 58),
    cow = life.creatures.find((c) => c instanceof Cow)!
  cow.allowed = () => false
  const car: Car = {
    x: cow.x - 100,
    y: cow.y,
    angle: 0,
    speed: 100,
    size: { length: 42, width: 19 },
  }
  for (let i = 0; i < 90; i++) {
    car.x += car.speed / 30
    life.update(1 / 30, man, { x: 0, y: 0, w: 96 * M, h: 96 * M }, car)
  }

  expect(car.speed).toBe(0)
  expect(car.x + 21).toBeLessThanOrEqual(cow.x)

  // Backwards it can leave.
  car.speed = -50
  life.update(1 / 30, man, { x: 0, y: 0, w: 96 * M, h: 96 * M }, car)
  expect(car.speed).toBe(-50)
})

test('a dog, a cat and a cow stay and show a heart when they are petted', () => {
  const map = village()
  for (const Kind of [Dog, Cat, Cow, Horse, Mouse]) {
    const one = new Kind(map, numbers(), at(40, 55), 0),
      man = at(42, 55),
      { x, y } = one
    expect(one.canBePetted(man)).toBe(true)
    one.pet(man)
    expect(man.side).toBe(1)
    pass(one, 2, man)

    expect(one.words).toBe(HEART)
    expect([one.x, one.y]).toEqual([x, y])
    pass(one, 1, man)
    expect(one.words).not.toBe(HEART)
  }
})

test('a petted animal goes on when the player leaves', () => {
  const dog = new Dog(village(), numbers(), at(40, 55), 0)
  dog.pet(at(42, 55))
  pass(dog, 60)

  expect(dog.distance(at(40, 55))).toBeGreaterThan(0)
})

test('a frog cannot be petted', () => {
  const frog = new Frog(village(), numbers(), at(40, 79), 0)

  expect(frog.canBePetted(at(40, 79))).toBe(false)
})

test('a cat comes to someone who stands still and trusts after petting', () => {
  const cat = new Cat(village(), numbers(), at(40, 55), 0),
    man = at(46, 55)
  pass(cat, 6, man)
  expect(cat.canBePetted(man)).toBe(true)

  // Someone new who walks up is not trusted.
  const shy = new Cat(village(), numbers(), at(40, 55), 0),
    walker = at(43, 55)
  pass(shy, 1, walker, () => (walker.x += 0.1))
  expect(shy.distance(walker)).toBeGreaterThan(4 * M)

  cat.pet(man)
  pass(cat, 3, man)
  const { x, y } = cat
  pass(cat, 0.5, man, () => (man.y += 0.1))
  expect(cat.distance({ x, y })).toBeLessThan(M)
})

test('only an animal within reach is offered for petting', () => {
  const map = village({ barriers: [['pasture', fence]] }),
    { life, man } = live(map, 1, 41, 58),
    cow = life.creatures.find((c) => c instanceof Cow)!
  Object.assign(man, { x: cow.x + 20, y: cow.y })
  expect(life.pettable(man)).toBeInstanceOf(Cow)

  Object.assign(man, { x: 2 * M, y: 2 * M })
  expect(life.pettable(man)).toBeUndefined()
})

/** A family in the middle of the meadow. */
function family(map = village()) {
  const deer: Deer[] = [],
    home = at(45, 52)
  new Deer(map, numbers(1), home, 'doe', deer)
  new Deer(map, numbers(2), home, 'fawn', deer, at(48, 52))
  new Deer(map, numbers(3), home, 'stag', deer, at(45, 48))
  const update = (seconds: number, man: Walker) =>
    deer.forEach((one) => one.update(seconds, man))
  return { deer, all: { update } }
}

test('a family of deer walks about and stays together', () => {
  const { deer, all } = family(),
    [doe, fawn, stag] = deer,
    start = { x: doe.x, y: doe.y }
  let far = 0
  pass(all, 180, nobody, () => {
    far = Math.max(far, doe.distance(start))
    expect(fawn.distance(doe)).toBeLessThan(10 * M)
    expect(stag.distance(doe)).toBeLessThan(14 * M)
  })

  expect(far).toBeGreaterThan(4 * M)
})

test('deer run away from someone who walks up to them', () => {
  const { deer, all } = family(),
    man = at(30, 52)
  pass(all, 4, man, () => (man.x += 1))

  for (const one of deer) expect(one.distance(man)).toBeGreaterThan(9 * M)
})

test('a fawn comes to someone who stands still, and petting it calms all', () => {
  const { deer, all } = family(),
    [, fawn] = deer,
    man = at(32, 52)
  pass(all, 40, man)
  expect(fawn.canBePetted(man)).toBe(true)

  fawn.pet(man)
  expect(fawn.words).toBe(HEART)
  const before = deer.map(({ x, y }) => ({ x, y }))
  pass(all, 1, man, () => (man.y += 0.1))
  deer.forEach((one, i) => expect(one.distance(before[i])).toBeLessThan(4 * M))
})

test('deer come to feed in the hand, eat it and can be petted', () => {
  const { deer, all } = family(),
    man = { ...at(20, 52), lures: true }
  // Also to somebody who walks up to them
  pass(all, 30, man, () => (man.x = Math.min(30 * M, man.x + 1)))
  for (const one of deer) expect(one.canBePetted(man)).toBe(true)
  for (const one of deer)
    for (const other of deer)
      if (one !== other) expect(one.distance(other)).toBeGreaterThan(8)

  const [doe] = deer
  expect(doe.isHungry(man)).toBe(true)
  doe.feed(man)
  expect(doe.words).toBe(HEART)
  expect(doe.isHungry(man)).toBe(false)
  expect(deer[2].isHungry(man)).toBe(true)
  pass(all, 62, man)
  expect(doe.isHungry(man)).toBe(true)
})

test('deer follow feed away from their meadow and go home without it', () => {
  const { deer, all } = family(),
    [doe] = deer,
    man = { ...at(45, 60), lures: true }
  pass(all, 20, man)
  pass(all, 20, man, () => (man.x = Math.min(88 * M, man.x + 2)))
  expect(doe.distance(at(45, 52))).toBeGreaterThan(33 * M)

  man.lures = false
  pass(all, 240, nobody)
  expect(doe.distance(at(45, 52))).toBeLessThan(33 * M)
})

test('deer get out of the way of a car', () => {
  const { deer } = family()

  expect(driveAt(deer[0], deer[0])).toEqual([])
})

test('a horse stays on its meadow and comes to the player', () => {
  const map = village({ barriers: [['pasture', fence]] }),
    horse = new Horse(map, numbers(), at(40, 58), 0),
    man = at(48, 58)
  pass(horse, 60, nobody, () => expect(horse.y).toBeGreaterThan(40 * M))
  Object.assign(man, { x: horse.x + 7 * M, y: horse.y })
  pass(horse, 6, man)

  expect(horse.canBePetted(man)).toBe(true)
})

test('mice live at barns, scurry away and come to someone who stands still', () => {
  const map = village({ buildings: [{ ...house, form: 'scheune' }] }),
    mice = homes(map)
      .flatMap((home) => home.make(numbers()))
      .filter((c) => c instanceof Mouse),
    [mouse] = mice
  expect(mice.length).toBe(3)

  const man = at(mouse.x / M - 2, mouse.y / M)
  pass(mouse, 1, man)
  expect(mouse.distance(man)).toBeGreaterThan(3 * M)
  pass(mouse, 6, man)
  expect(mouse.canBePetted(man)).toBe(true)
})

test('people cross at a corner and otherwise keep off the street', () => {
  const { map } = passer([['street_lamp', 40, 26]]),
    net = corners(map)
  let street = 0,
    all = 0
  for (let i = 0; i < 6; i++) {
    const one = new Passer(map, numbers((i + 1) * 7919), net[0], net[1], 0)
    pass(one, 40, nobody, () => {
      all++
      if (map.edge(1, one.x, one.y) < 0) street++
    })
  }
  expect(street / all).toBeLessThan(0.05)
})

test('passers-by wait their turn to look for a way', () => {
  const { map } = passer(),
    [from, to] = corners(map),
    scout = new Scout(0),
    one = new Passer(map, numbers(), from, to, 0, FAIR, scout),
    { x } = one
  pass(one, 1)
  expect(one.x).toBe(x)
  scout.limit(100)
  pass(one, 1, nobody, () => scout.next())
  expect(one.x).not.toBe(x)
})

test('a long search goes on in the next pictures and finds the same way', () => {
  const { map } = passer(),
    [from, to] = corners(map),
    at = { x: from.x, y: from.y + 30 },
    goal = { x: to.x, y: to.y + 30 },
    scout = new Scout(20)
  let found: unknown,
    pictures = 1
  scout.look(search(map, at, [goal]), (way) => (found = way))
  expect(scout.free).toBe(false)
  while (found === undefined && pictures < 1000) {
    scout.next()
    pictures++
  }
  expect(pictures).toBeGreaterThan(3)
  expect(found).toEqual(footway(map, at, [goal]))
  scout.next()
  expect(scout.free).toBe(true)
})

test('a passer-by who is sent elsewhere forgets the way that is looked for', () => {
  const { map } = passer(),
    [from, to] = corners(map),
    scout = new Scout(5),
    one = new Passer(map, numbers(), from, to, 0, FAIR, scout)
  one.update(1 / 30, nobody)
  const goal = { x: one.x + 24, y: one.y }
  expect(one.send(goal, 'Moin!')).toBe(true)
  for (let i = 0; i < 300; i++) {
    scout.next()
    one.update(1 / 30, nobody)
  }
  expect(one.state).toBe('there')
})

test('children are out by day and at home in the dark', () => {
  const kids = (dark: boolean) => {
    const map = street()
    Object.defineProperty(map, 'dark', { value: dark })
    return [1, 2, 3]
      .map((i) => live(map, 20, 45, 60, i * 7919))
      .reduce((all, { kids, people }) => {
        expect(people).toBeGreaterThan(0)
        return all + kids
      }, 0)
  }
  expect(kids(false)).toBeGreaterThan(0)
  expect(kids(true)).toBe(0)
})

test('a child is not asked for help and greets in its own words', () => {
  const map = village({ buildings: [house] }),
    [from, to] = corners(map),
    one = new Passer(map, numbers(), from, to, { kid: 1 })
  expect(one.idle).toBe(false)
  expect(one.look()).toContain('child1')
  expect(new Passer(map, numbers(), from, to, 1).idle).toBe(true)
})

test('the animals may also move in later, bit by bit', () => {
  const map = village({
      things: Array.from({ length: 6 }, (_, i): Thing => ['tree', 40 + i, 60]),
    }),
    view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    man = { x: -5000, y: -5000, side: 0 as const, step: 0 },
    at = { x: 50 * M, y: 50 * M },
    kinds = (life: Life) =>
      life.creatures
        .filter((c) => !(c instanceof Passer))
        .map((c) => `${c.constructor.name} ${c.x} ${c.y}`)
        .sort(),
    now = new Life(map, map, () => 0.5),
    later = new Life(map, map, () => 0.5, [], true)
  for (const life of [now, later]) life.graze(7, at)
  later.update(0, man, view)
  expect(kinds(later)).toHaveLength(1)
  let steps = 0
  for (const _ of later.settle()) steps++
  expect(steps).toBeGreaterThan(20)
  now.update(0, man, view)
  later.update(0, man, view)
  expect(kinds(now).length).toBeGreaterThan(1)
  expect(kinds(later)).toEqual(kinds(now))
})
