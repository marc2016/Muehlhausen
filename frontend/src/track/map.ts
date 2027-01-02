import { GameMap } from '../map/map'
import { inFrame, type Lot } from './lot'

/** The ground of the test ground: always in summer, but with ice on the rink. */
export function trackMap({ world, images, rink }: Lot): GameMap {
  const map = new GameMap(world, images)
  map.ice = (x, y) => inFrame(rink, x, y)
  return map
}
