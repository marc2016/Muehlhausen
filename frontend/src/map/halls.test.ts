import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { hallLights, ofEstate } from './halls'
import type { Building, World } from './map'
import { WORKS } from './works'
import { YARD } from './yards'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  plan: { things: [string, number, number][] } = JSON.parse(
    readFileSync('../tools/map/source/estate.json', 'utf8'),
  ),
  halls = world.buildings.filter((b) => ofEstate(b) && b.hall)

it('knows each part of a front', () => {
  expect(halls.length).toBeGreaterThan(50)
  for (const { hall } of halls) expect(hall!.front).toMatch(/^[oewgdscp_]+$/)
})

it('can draw all that stands in the yards', () => {
  const unknown = plan.things
    .map(([kind]) => kind)
    .filter((kind) => !YARD[kind] && !(kind in WORKS))
  expect(unknown).toEqual([])
})

it('joins the pieces of a hall without a gap', () => {
  const at = (x: number, y: number) =>
    halls.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)
      ?.hall!.joins ?? ''
  const pieces = halls.filter((b) => b.hall!.joins)
  expect(pieces.length).toBe(10)
  for (const b of pieces) {
    const { joins } = b.hall!
    if (joins!.includes('s')) expect(at(b.x + 1, b.y + b.h)).toContain('n')
    if (joins!.includes('e')) expect(at(b.x + b.w, b.y + 1)).toContain('w')
  }
})

it('lights the gates at night, but no inner wall', () => {
  const b = { x: 0, y: 0, w: 20, h: 20, floors: 1 } as Building
  expect(
    hallLights({ ...b, hall: { front: '_g', cloth: 'hell' } }),
  ).toHaveLength(1)
  expect(
    hallLights({ ...b, hall: { front: '_g', cloth: 'hell', joins: 's' } }),
  ).toEqual([])
})
