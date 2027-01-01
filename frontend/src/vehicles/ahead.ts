import type { Baked } from './bake.worker'
import type { KindName } from './kinds'
import { install } from './model'
import { shapes } from './shapes'

/**
 * Has the shapes of these kinds of vehicles worked out beside the game, the first
 * ones first. Without it, or until it is done, the game does that itself, a little
 * in each frame. Returns how to stop it.
 */
export function bakeAhead(kinds: KindName[]): () => void {
  if (typeof Worker === 'undefined') return () => {}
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
    }
    worker.postMessage(kinds)
    return () => worker.terminate()
  } catch {
    // Not every page may start one.
    return () => {}
  }
}
