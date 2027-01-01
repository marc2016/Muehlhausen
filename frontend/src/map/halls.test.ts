import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { estateBuilding, hallLights, ofEstate } from './halls'
import { type Building, M, type World } from './map'
import { PixelCanvas } from './pixels'
import { LARGE } from './works'
import { isMovable } from '../vehicles/wares'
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
    .filter((kind) => !YARD[kind] && !(kind in LARGE) && !isMovable(kind))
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

it('draws every hall for each season and by night, also without a real canvas', () => {
  // The worker has only the commands of PixelCanvas, and these throw if one is missing.
  const seen = new Set<string>()
  for (const b of world.buildings.filter(ofEstate)) {
    const kinds = [b.look, b.hall?.cloth, b.hall?.roof, b.hall?.top, b.floors]
    if (seen.has(kinds.join())) continue
    seen.add(kinds.join())
    for (const [snow, lit] of [
      [false, false],
      [true, true],
    ]) {
      const { c } = estateBuilding(b, snow, lit)
      expect(c).toBeInstanceOf(PixelCanvas)
      expect(c.width).toBeGreaterThanOrEqual(b.w * M * 2)
    }
  }
}, 30_000)

it('draws all that stands in the yards, also without a real canvas', () => {
  for (const [kind, { draw }] of Object.entries(YARD))
    for (const season of ['sommer', 'winter'] as const)
      expect(draw(season).c.width, kind).toBeGreaterThan(0)
})
