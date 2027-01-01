import type { GameMap } from '../map/map'

/** Fields, pitches and the yard of the fire brigade, on which nobody camps or digs. */
const CROP = new Set(['wheat', 'maize', 'beet', 'furrow', 'pitch', 'forecourt'])

/** Is there open ground: no road, water, track, path, crop or doorstep? */
export const soft = (map: GameMap, x: number, y: number) =>
  map.water(x, y) > 4 &&
  map.edge(1, x, y) > 4 &&
  map.edge(2, x, y) > 3 &&
  map.walk(x, y) > 3 &&
  !map.door(x, y) &&
  !CROP.has(map.cover(x, y)) &&
  !map.onRails(x, y)
