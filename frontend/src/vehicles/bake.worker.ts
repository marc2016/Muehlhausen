import type { KindName } from './kinds'
import { cellsOf, type Model } from './model'
import { moving, shapes, standing } from './shapes'

// Works out the shapes of vehicles beside the game, which would stop for each of them.

/** One shape that is done: the kind, its place in `shapes`, and the cells. */
export interface Baked {
  kind: KindName
  index: number
  cells: Uint8Array
  names: string[]
}

/** The kinds to work out: in all their shapes, or only as they are seen at the start. */
export interface Ask {
  kinds: readonly KindName[]
  all: boolean
}

const done = new Set<Model>()

function work(kind: KindName, models: Model[]) {
  const places = shapes(kind)
  for (const model of models) {
    // Many kinds share the figure that sits on them.
    if (done.has(model)) continue
    done.add(model)
    const { cells, names } = cellsOf(model),
      baked: Baked = { kind, index: places.indexOf(model), cells, names }
    postMessage(baked, { transfer: [cells.buffer] })
  }
}

addEventListener('message', ({ data: { kinds, all } }: MessageEvent<Ask>) => {
  // Those that are seen first come first.
  for (const kind of kinds) work(kind, standing(kind))
  for (const kind of kinds) work(kind, moving(kind))
  if (!all) return
  for (const kind of kinds) work(kind, shapes(kind))
  postMessage(null)
})
