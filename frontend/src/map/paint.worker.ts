import { GameMap } from './map'
import { type Dress, type Order, paint, type Painted } from './paint'

// Draws pieces of the village beside the game, which goes on meanwhile. It has a map of its own.

let map: GameMap

function wear({ season, advent, thaw, lit }: Dress) {
  if (season !== map.season || advent !== map.advent || thaw !== map.thaw)
    map.setSeason(season, advent, thaw)
  map.setNight(lit, lit)
}

addEventListener('message', ({ data }: MessageEvent<Order>) => {
  if ('world' in data) {
    const { season, advent, thaw } = data.dress
    map = new GameMap(data.world, data.images, season, advent, thaw)
  }
  if ('stages' in data) map.setStages(data.stages)
  if ('walls' in data) map.repainted(data.walls)
  if ('dress' in data) return wear(data.dress)
  if (!('piece' in data)) return
  const c = paint(map, data.piece),
    { width, height } = c,
    { buffer: pixels } = c
      .getContext('2d')!
      .getImageData(0, 0, width, height).data,
    answer: Painted = { id: data.id, width, pixels }
  postMessage(answer, { transfer: [pixels] })
})
