import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { layoutOf, solidsOf as standsOf } from '../feasts/sites'
import { Fleet } from '../vehicles/fleet'
import { doorsOf, house, leaning } from './houses'
import { GameMap, M, type World } from './map'
import { fits } from './player'
import { png } from './png'
import type { TextureStore } from './textures'
import { DECORATIONS, decorate, inTime, solidsOf, turnOf } from './winterDecor'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  /** The same with one byte for each place, as the game reads it. */
  single = (name: string) => picture(name).filter((_, i) => i % 4 === 0),
  images = {
    land: single('land'),
    edges: picture('edges'),
    walks: single('walks'),
    heights: picture('height'),
  },
  /** Before anything is put up. */
  bare = new GameMap(world, images),
  all = decorate(bare),
  solid = all.flatMap((thing) =>
    solidsOf(thing).map((box) => ({ thing, box })),
  ),
  blocks = (x: number, y: number) =>
    solid.find(({ box: [a, b, c, d] }) => x >= a && x <= c && y >= b && y <= d)
      ?.thing

test('each kind is found in Mühlhausen and in Uelzen, and the same each time', () => {
  const once = ['christmas_pyramid', 'crib', 'crib_sheep', 'beach_chairs']
  for (const kind of Object.keys(DECORATIONS)) {
    const places = all.filter(([name]) => name === kind)
    expect(places.length, kind).toBeGreaterThan(0)
    if (once.includes(kind)) continue
    expect(
      places.some(([, x]) => x > 0),
      `${kind} in Mühlhausen`,
    ).toBe(true)
    expect(
      places.some(([, x]) => x < 0),
      `${kind} in Uelzen`,
    ).toBe(true)
  }
  expect(decorate(bare)).toEqual(all)
})

test('decorations stand on free ground and never in a street', () => {
  for (const { thing, box } of solid) {
    const [a, b, c, d] = box
    for (const x of [a, (a + c) / 2, c])
      for (const y of [b, d]) {
        const where = `${thing} at ${x / M}, ${y / M}`
        expect(bare.edge(1, x, y), where).toBeGreaterThan(0)
        expect(bare.blocked(x, y), where).toBe(false)
      }
  }
})

test('nothing stands in the way of doors, vehicles and feasts', () => {
  for (const b of world.buildings)
    for (const at of doorsOf(b))
      for (const up of [2, 6, 10])
        expect(blocks(b.x * M + at, (b.y + b.h) * M + up)).toBeUndefined()
  for (const feast of ['knut', 'christmas'] as const)
    for (const { left, right, top, bottom } of layoutOf(feast).flatMap(
      standsOf,
    ))
      for (let y = top; y <= bottom; y += 4)
        for (let x = left; x <= right; x += 4)
          expect(blocks(x, y)).toBeUndefined()
  const vehicles = (map: GameMap) =>
      new Fleet({} as Scene, {} as TextureStore, map, world).vehicles
        .filter(({ x }) => x > -1e5)
        .map(({ kind }) => kind)
        .sort(),
    winter = new GameMap(world, images, 'winter', true)
  expect(vehicles(winter)).toEqual(vehicles(new GameMap(world, images)))
})

test('each thing has its time, and nobody runs into it before', () => {
  const at = (kind: string) =>
    (
      [
        ['winter', true],
        ['kahl', true],
        ['winter', false],
        ['kahl', false],
        ['sommer', false],
      ] as const
    ).map(([season, advent]) => inTime(kind, { season, advent }))
  expect(at('crib')).toEqual([true, true, false, false, false])
  expect(at('fire_basket')).toEqual([true, true, true, true, false])
  expect(at('igloo')).toEqual([true, false, true, false, false])
  expect(at('shop_tub')).toEqual([false, false, true, true, false])
  expect(at('tree')).toEqual([true, true, true, true, true])

  const map = new GameMap(world, images, 'winter', true),
    { box } = solid.find(({ thing }) => thing[0] === 'igloo')!,
    inside = [(box[0] + box[2]) / 2, box[3] - 2] as const,
    seen = () =>
      map
        .view(box[0], box[1] - 40, 40, 60)
        .filter(({ id }) => (id as { t?: unknown[] }).t?.[0] === 'igloo').length
  expect(map.blocked(...inside)).toBe(true)
  expect(seen()).toBe(1)
  map.setSeason('kahl', true)
  expect(map.blocked(...inside)).toBe(false)
  expect(seen()).toBe(0)
  expect(fits(map, ...inside)).toBe(true)
})

test('a helper can draw everything, in all its turns', () => {
  for (const [kind, { draw, turns }] of Object.entries(DECORATIONS))
    for (const season of ['winter', 'kahl'] as const)
      for (let turn = 0; turn < (turns?.[0] ?? 1); turn++)
        expect(draw(season, turn, 90).width, kind).toBeGreaterThan(0)
  expect(turnOf('fire_basket', 200)).toBe(1)
})

test('the walls of some houses are decorated, between their windows', () => {
  const seen = { sledge: 0, skis: 0, climber: 0, star: 0 }
  world.buildings.forEach((b, i) => {
    if (b.form !== 'haus') return
    for (const name of Object.keys(leaning(b, i)) as (keyof typeof seen)[])
      seen[name]++
  })
  for (const [name, count] of Object.entries(seen))
    expect(count, name).toBeGreaterThan(20)
  const i = world.buildings.findIndex((b, id) => 'climber' in leaning(b, id))
  expect(house(world.buildings[i], i, 'winter', true).c.w).toBeGreaterThan(0)
})

test('after Christmas a snowflake shines on the street lamps until spring', () => {
  const map = new GameMap(world, images, 'winter', true),
    [, x, y] = world.things.find(([kind]) => kind === 'street_lamp')!,
    at = { x: x * M, y: y * M },
    lights = () =>
      map
        .lamps(at.x - 16, at.y - 4, 32, 8)
        .filter((lamp) => Math.abs(lamp.x - at.x) < 12),
    christmas = lights()
  map.setSeason('kahl', false)
  const winter = lights()
  map.setSeason('sommer', false)
  const summer = lights().length
  expect(christmas.some(({ white }) => white)).toBe(false)
  expect(winter.some(({ white }) => white)).toBe(true)
  expect(winter).toHaveLength(summer + 1)
})

test('snowmen of three sizes stand in the gardens', () => {
  const sizes = all
    .filter(([kind]) => kind === 'garden_snowman')
    .map(([, , , sort]) => Math.floor((sort as number) / 3))
  expect(new Set(sizes)).toEqual(new Set([0, 1, 2]))
})
