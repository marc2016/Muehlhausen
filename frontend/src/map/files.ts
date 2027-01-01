import { edgeSquares, type Surface, landSquares, walkSquares } from './squares'
import { sizeOf, unpack } from './unpack'

/** The pictures of the map that are fetched with it. */
export const IMAGES = ['land', 'edges', 'walks', 'height'] as const

/** The map as it comes from the server, its pictures as numbers in squares. */
export interface MapFiles {
  world: unknown
  ground: Surface
}

/** What the helper answers: the pictures, or that it cannot. */
export type Unpacked = Surface | null

/** Fetches the pictures, whose addresses are in the order of `IMAGES`, and packs them one after the other. */
export async function fetchGround(addresses: string[]): Promise<Surface> {
  const [land, edges, walks, height] = await Promise.all(
      addresses.map(async (address) => {
        const answer = await fetch(address)
        if (!answer.ok) throw new Error(`${address}: ${answer.status}`)
        return answer.arrayBuffer()
      }),
    ),
    packed = async <T>(
      file: ArrayBuffer,
      pack: (all: Uint8ClampedArray, w: number, h: number) => T,
    ) => pack(await unpack(file), ...sizeOf(file))
  return {
    land: await packed(land, landSquares),
    edges: await packed(edges, edgeSquares),
    walks: await packed(walks, walkSquares),
    heights: await unpack(height),
  }
}

let fetched: MapFiles | null = null,
  underway: Promise<MapFiles> | null = null

/**
 * The pictures of the map as numbers. A helper beside the game fetches and
 * unpacks them, because that takes most of a second, in which the game would
 * stand still.
 */
function helped(addresses: string[]): Promise<Surface> {
  return new Promise((done, failed) => {
    const worker = new Worker(new URL('./files.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }: MessageEvent<Unpacked>) => {
      worker.terminate()
      if (data) done(data)
      else failed(new Error('map pictures'))
    }
    worker.onerror = (event) => {
      event.preventDefault()
      worker.terminate()
      failed(new Error('map pictures'))
    }
    worker.postMessage(addresses)
  })
}

async function fetchAll(): Promise<MapFiles> {
  // The helper lives in another folder than the page.
  const addresses = IMAGES.map(
      (name) => new URL(`map/${name}.png`, document.baseURI).href,
    ),
    answer = await fetch('map/world.json')
  if (!answer.ok) throw new Error(`map/world.json: ${answer.status}`)
  const [world, ground] = await Promise.all([
    answer.json() as Promise<unknown>,
    // Without the helper the game does the same work itself.
    helped(addresses).catch(() => fetchGround(addresses)),
  ])
  return { world, ground }
}

/**
 * Fetches the map. This begins while the title is still shown, so that nobody
 * waits for it after the tap. After a failure the next call tries again.
 */
export function fetchMap(): Promise<MapFiles> {
  underway ??= fetchAll().then(
    (files) => (fetched = files),
    (error: unknown) => {
      underway = null
      throw error
    },
  )
  return underway
}

/** What is there already, or null while it is on its way or after it failed. */
export const fetchedMap = () => fetched
