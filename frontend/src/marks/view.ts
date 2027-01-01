import { BEER_NAMES } from '../brew/beer'
import { glass } from '../map/breweryArt'
import { type Canvas, hash, type SeasonName } from '../map/art'
import type { Item } from '../map/map'
import { heapPicture } from '../vehicles/barrow'
import { heapOf, heapPile } from '../vehicles/barrows'
import type { Pile } from '../vehicles/opentrailer'
import {
  cleared,
  flower,
  hole,
  plantedTree,
  sawdust,
  snowman,
  tipping,
  treeOf,
  trunk,
} from './look'
import { type Mark, type Marks, stageAt } from './marks'
import { LAID, TRUNK } from './trunk'

/** On the ground, below everything that stands. */
const FLAT = -0.45
/** Milliseconds that a tree needs to fall and then lies there. */
const FALLS = 900
const LIES = 700

/** A heap on the ground. */
export function heapItem(
  id: object,
  x: number,
  y: number,
  pile: Pile,
  count: number,
): Item {
  const c = heapPicture(pile, count)
  return {
    id,
    c,
    x: Math.floor(x - c.w / 2),
    // The ground of the model is this far above the lower edge.
    y: Math.floor(y - c.h + c.w / 2),
    base: y,
  }
}

/** Shows everything of the marks but the felled trees of the map, which the map shows. */
export class MarksView {
  /** What stands for a tree that falls, by its mark. */
  private readonly falling = new WeakMap<Mark, object>()

  items(
    marks: Marks,
    season: SeasonName,
    /** Is this place in or close to the view? */
    seen: (x: number, y: number) => boolean,
    /** The picture of the tree of the map at a place, if there is one. */
    whole: (x: number, y: number) => Canvas | null,
  ): Item[] {
    const items: Item[] = [],
      stand = (id: object, c: Canvas, { x, y }: Mark, base = y) =>
        items.push({
          id,
          c,
          x: Math.floor(x - c.w / 2),
          y: Math.floor(y - c.h + 2),
          base,
        }),
      lie = (id: object, c: Canvas, { x, y }: Mark, above: number) =>
        items.push({
          id,
          c,
          x: Math.floor(x - c.w / 2),
          y: Math.floor(y - above),
          base: FLAT,
        })
    for (const mark of marks.all()) {
      if (!seen(mark.x, mark.y)) continue
      const { kind, sort, x, y } = mark,
        age = marks.age(mark),
        seed = Math.floor(hash(x, y, 9) * 6)
      if (kind === 'hole') lie(mark, hole(), mark, 11)
      else if (kind === 'sawdust')
        items.push({
          id: mark,
          c: sawdust(),
          x: Math.floor(x + TRUNK.from),
          y: Math.floor(y - 8),
          base: FLAT,
        })
      else if (kind === 'trunk') {
        const c = trunk()
        // Until then the whole tree falls.
        if (age >= LAID)
          items.push({
            id: mark,
            c,
            x: Math.floor(x + TRUNK.from - 1),
            y: Math.floor(y - c.h + 3),
            base: y,
          })
      } else if (kind === 'snowman') {
        if (season === 'winter') stand(mark, snowman(sort), mark)
      } else if (kind === 'cleared') {
        // Lanes are drawn by SlabsView.
        if (season === 'winter' && !sort) lie(mark, cleared(seed), mark, 17)
      } else if (kind === 'flower')
        stand(mark, flower(sort, stageAt(age)), mark)
      else if (kind === 'heap') {
        const lies = heapOf(sort)
        if (lies && (lies.what !== 'snow' || season === 'winter'))
          items.push(heapItem(mark, x, y, heapPile(lies.what), lies.count))
      } else if (kind === 'beer' && BEER_NAMES[sort])
        stand(mark, glass(BEER_NAMES[sort]), mark)
      else if (kind === 'tree')
        stand(mark, plantedTree(sort, stageAt(age), season, seed), mark)
      if ((kind !== 'felled' && !mark.again) || age > FALLS + LIES) continue
      const c = kind === 'tree' ? treeOf(sort, season, seed) : whole(x, y)
      if (!c) continue
      let id = this.falling.get(mark)
      if (!id) this.falling.set(mark, (id = {}))
      const fallen = tipping(c, age / FALLS)
      items.push({
        id,
        c: fallen,
        x: Math.floor(x - fallen.w / 2),
        y: Math.floor(y - fallen.h + 9),
        base: y + 1,
      })
    }
    return items
  }
}
