import type { KindName } from './kinds'
import { cellsOf, type Model } from './model'
import { shapes } from './shapes'

// Works out the shapes of vehicles beside the game, which would stop for each of them.

/** One shape that is done: the kind, its place in `shapes`, and the cells. */
export interface Baked {
  kind: KindName
  index: number
  cells: Uint8Array
  names: string[]
}

const done = new Set<Model>()

addEventListener('message', ({ data }: MessageEvent<KindName[]>) => {
  for (const kind of data)
    shapes(kind).forEach((model, index) => {
      // Many kinds share the figure that sits on them.
      if (done.has(model)) return
      done.add(model)
      const { cells, names } = cellsOf(model),
        baked: Baked = { kind, index, cells, names }
      postMessage(baked, { transfer: [cells.buffer] })
    })
  postMessage(null)
})
