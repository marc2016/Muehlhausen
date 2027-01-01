import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { KINDS } from '../vehicles/kinds'
import { type Ground, hasRoom } from '../vehicles/drive'
import { parked } from '../vehicles/parked'
import { FireGate, type Roller } from './firehouse'
import { GameMap, M, type World } from './map'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  empty = new Uint8ClampedArray(0),
  open = (map: GameMap): Ground => ({
    // Only what is built counts here, as there are no pictures of streets and water.
    blocked: (x, y) =>
      (map.built(x, y) && !map.garaged(x, y)) ||
      (map.gateShut && map.garaged(x, y, false) && !map.garaged(x, y)),
    road: () => true,
  }),
  map = new GameMap(
    world,
    { land: empty, edges: empty, walks: empty, heights: empty },
    'sommer',
    false,
  ),
  at = map.gateway!,
  walker = (dx: number, dy: number): Roller => ({
    x: at.x + dx,
    y: at.y + dy,
    half: 0,
  })

const wait = (gate: FireGate, seconds: number, all: Roller[]) => {
  for (let t = 0; t < seconds; t += 0.1) gate.update(0.1, all)
}

test('the gate opens for whoever comes, and closes behind them', () => {
  const gate = new FireGate(map),
    ground = open(map)
  wait(gate, 3, [walker(0, 90)])
  expect(gate.up).toBe(0)
  expect(ground.blocked(at.x, at.y - 2)).toBe(true)
  wait(gate, 3, [walker(0, 20)])
  expect(gate.up).toBe(1)
  expect(ground.blocked(at.x, at.y - 2)).toBe(false)
  // Beside the gate is the wall.
  expect(ground.blocked(at.x + 30, at.y - 2)).toBe(true)
  // Nobody is shut in.
  wait(gate, 3, [walker(10, -40)])
  expect(gate.up).toBe(1)
  wait(gate, 3, [])
  expect(gate.up).toBe(0)
})

test('the fire engine waits in the garage and can drive out to the street', () => {
  const gate = new FireGate(map),
    ground = open(map),
    engine = parked(ground, world).find(
      (v) => v.kind === 'fire' && Math.abs(v.x - at.x) < 1,
    )!
  expect(engine.y).toBeLessThan(at.y)
  const { size } = KINDS.fire,
    down = { ...engine, y: at.y + 45 }
  expect(hasRoom(ground, { ...engine, y: at.y - 20 }, size)).toBe(false)
  wait(gate, 3, [{ x: engine.x, y: engine.y, half: 30 }])
  for (let y = engine.y; y < at.y + 60; y += 4)
    expect(hasRoom(ground, { ...engine, y }, size)).toBe(true)
  // It turns on the yard and leaves at its corner.
  for (let x = down.x; x > 139 * M; x -= 4)
    expect(
      hasRoom(ground, { ...down, x, y: 659 * M, angle: Math.PI }, size),
    ).toBe(true)
})

test('what is still partly in the garage is drawn behind the front', () => {
  expect(map.depthAt(at.x, at.y + 10, at.y - 20)).toBeLessThan(at.y)
  expect(map.depthAt(at.x, at.y + 40, at.y + 10)).toBe(at.y + 40)
  expect(map.depthAt(at.x + 200, at.y + 10, at.y - 20)).toBe(at.y + 10)
})
