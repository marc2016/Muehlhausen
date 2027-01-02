import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { cowHall } from './byre'
import { GameMap, M, type World } from './map'
import { fits, walk, type Walker } from './player'
import { grey, png } from './png'
import { CowHall, HALL, Stable } from './stable'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(
    world,
    {
      land: grey('public/map/land.png'),
      edges: picture('edges'),
      walks: grey('public/map/walks.png'),
      heights: picture('height'),
    },
    'sommer',
    false,
  ),
  byre = world.buildings.find((b) => b.look === 'byre')!,
  left = byre.x * M,
  right = (byre.x + byre.w) * M,
  front = (byre.y + byre.h) * M,
  hall = new CowHall()

/** Walks on until something happens, at most for so many seconds. */
function go(
  ground: { blocked(x: number, y: number): boolean },
  man: Walker,
  way: number,
  until: () => boolean,
) {
  for (let t = 0; t < 30 && !until(); t += 1 / 30)
    walk(ground, man, way, 0, 1 / 30)
  return until()
}

test.each([
  [0, left - 40, 1],
  [1, right + 40, -1],
])('one walks from the yard to gate %i', (door, x, way) => {
  const man: Walker = { x, y: front - 18, side: 0, step: 0 }
  expect(
    go(map, man, way, () => map.gate(man.x, man.y, way)?.door === door),
  ).toBe(true)
  expect(map.gate(man.x, man.y, way)!.building).toBe(byre)
  // Whoever turns round goes back to the yard.
  expect(map.gate(man.x, man.y, -way)).toBe(null)
})

test('one comes out of a gate with room to stand, and away from it', () => {
  for (const door of [0, 1]) {
    const at = map.outside(door)!
    expect(fits(map, at.x, at.y)).toBe(true)
    for (const way of [-1, 1]) expect(map.gate(at.x, at.y, way)).toBe(null)
  }
})

test('between the bays the walls are closed', () => {
  for (let x = left + 50; x < right - 50; x += 20)
    expect(map.blocked(x, front - 10)).toBe(true)
  expect(map.garaged(left + 20, front - 10)).toBe(true)
  expect(map.garaged(left + 20, front - 60)).toBe(false)
})

test('the alley leads from one gate to the other', () => {
  for (const [from, way, out] of [
    [4, 1, 1],
    [hall.w - 4, -1, 0],
  ]) {
    const man: Walker = { x: from, y: hall.alley, side: 0, step: 0 }
    expect(hall.out(man.x)).toBe(null)
    expect(go(hall, man, way, () => hall.out(man.x) !== null)).toBe(true)
    expect(hall.out(man.x)).toBe(out)
  }
  // The cows have their side for themselves.
  expect(fits(hall, 300, HALL.walls[0] - 10)).toBe(false)
  expect(fits(hall, 300, HALL.walls[1] + 10)).toBe(false)
})

test('every cow at the walls can be petted, and the others cannot', () => {
  const petted = new Set()
  for (let x = 6; x < hall.w; x += 4)
    for (let y = HALL.walls[0]; y < HALL.walls[1]; y += 4)
      if (fits(hall, x, y)) petted.add(hall.near({ x, y }))
  petted.delete(undefined)
  const eating = hall.cows.filter((c) => c.doing === 'eating')
  expect(petted).toEqual(new Set(eating))
  expect(eating.length).toBeGreaterThan(15)
})

test('no cow has the number of another, also not of one in the other barn', () => {
  const stable = new Stable(),
    numbers = [stable, hall].flatMap((one) =>
      one.cows.map((cow) => one.number(cow)),
    )
  expect(new Set(numbers).size).toBe(numbers.length)
  // Saved games already hold those of the first barn.
  expect(stable.number(stable.cows[0])).toBe(0)
})

test('its picture is as wide as the building in every season', () => {
  for (const winter of [false, true])
    expect(cowHall(byre, winter, winter).c.w).toBeGreaterThanOrEqual(byre.w * M)
})
