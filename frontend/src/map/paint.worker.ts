import { GameMap } from './map'
import { overview } from './minimap'
import {
  type Dress,
  type Order,
  paint,
  type Painted,
  type PaintedBuilding,
  type Survey,
} from './paint'
import { reduce } from './reduce'

// Draws pieces of the village beside the game, which goes on meanwhile. It has a map of its own.

let map: GameMap

function wear({ season, advent, thaw, lit, at, cast }: Dress) {
  map.cast = cast
  if (season !== map.season || advent !== map.advent || thaw !== map.thaw)
    map.setSeason(season, advent, thaw)
  map.setNight(lit, lit, at)
}

addEventListener('message', ({ data }: MessageEvent<Order>) => {
  if ('world' in data) {
    const { season, advent, thaw, cast } = data.dress
    map = new GameMap(data.world, data.images, season, advent, thaw)
    map.cast = cast
  }
  if ('stages' in data) map.setStages(data.stages)
  if ('trading' in data) map.setMarket(data.trading)
  if ('walls' in data) map.repainted(data.walls)
  if ('dress' in data) return wear(data.dress)
  if ('survey' in data) {
    const answer: Survey = {
      season: map.season,
      plain: map.plain(),
      sheet: overview(map),
    }
    return postMessage(answer, {
      transfer: [answer.plain.data.buffer, answer.sheet.data.buffer],
    })
  }
  if ('building' in data) {
    const { id, building, coarse } = data,
      { c: whole, ov } = map.building(map.world.buildings[building], building),
      c = coarse > 1 ? reduce(whole, coarse) : whole,
      { width, height } = c,
      { buffer: pixels } = c
        .getContext('2d')!
        .getImageData(0, 0, width, height).data,
      answer: PaintedBuilding = {
        id,
        building,
        width,
        height,
        pixels,
        w: c.w,
        h: c.h,
        ov,
      }
    // A hall is large; it is not kept here as well.
    map.forget(building)
    return postMessage(answer, { transfer: [pixels] })
  }
  if (!('piece' in data)) return
  const c = paint(map, data.piece),
    { width, height } = c,
    { buffer: pixels } = c
      .getContext('2d')!
      .getImageData(0, 0, width, height).data,
    answer: Painted = { id: data.id, width, pixels }
  postMessage(answer, { transfer: [pixels] })
})
