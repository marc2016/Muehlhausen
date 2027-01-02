import type { Ask, Baked } from './bake.worker'
import type { KindName } from './kinds'
import { install } from './model'
import { shapes } from './shapes'

/** The kinds of vehicles that are parked near the start of the game. */
export const NEAR_START: readonly KindName[] = [
  'car',
  'estate',
  'tow',
  'sweeper',
  'cleaner',
  'boxTrailer',
  'flatTrailer',
  'rampTrailer',
  'smallBoatTrailer',
  'barrow',
  'camper',
  'tipper',
  'tractor',
  'combine',
  'tiny',
  'horseCart',
  'bus',
  'fire',
  'offroader',
  'pickup',
  'police',
  'bicycle',
  'skateboard',
  'alcove',
  'saloon',
  'van',
  // These drive around, or come into view soon.
  'taxi',
  'taxiVan',
  'cabrio',
  'classic',
  'kart',
  'doctor',
  'sleek',
  'gig',
  'landau',
  'lorry',
  'liner',
  'rescueHelicopter',
  'largeBoatTrailer',
]

let ready: Worker | undefined

function hire(): Worker | undefined {
  if (typeof Worker === 'undefined') return undefined
  try {
    const worker = new Worker(new URL('./bake.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }: MessageEvent<Baked | null>) => {
      if (!data) return worker.terminate()
      const model = shapes(data.kind)[data.index]
      if (model) install(model, data.cells, data.names)
    }
    worker.onerror = (event) => {
      // The game goes on without it.
      event.preventDefault()
      worker.terminate()
      if (ready === worker) ready = undefined
    }
    return worker
  } catch {
    // Not every page may start one.
    return undefined
  }
}

const ask = (worker: Worker | undefined, order: Ask) =>
  worker?.postMessage(order)

/**
 * Starts the helper while the title is shown, with what is seen first: one that is made
 * while the map is built begins only after that, and the village stays dark until then.
 */
export function standBy() {
  ready = hire()
  ask(ready, { kinds: NEAR_START, all: false })
}

/**
 * Has the shapes of these kinds of vehicles worked out beside the game, the first
 * ones first. Without it, or until it is done, the game does that itself, a little
 * in each frame. Returns how to stop it.
 */
export function bakeAhead(kinds: KindName[]): () => void {
  const worker = ready ?? hire()
  ready = undefined
  ask(worker, { kinds, all: true })
  return () => worker?.terminate()
}
