/** The pictures of the map that are fetched with it. */
export const IMAGES = ['land', 'edges', 'walks', 'height'] as const

type Name = (typeof IMAGES)[number]

/** Of these only one number for each pixel is needed, of the others four. */
export const GREY: readonly Name[] = ['land', 'walks']

/** The map as it comes from the server, its pictures as plain numbers. */
export interface MapFiles {
  world: unknown
  pixels: Record<Name, Uint8ClampedArray>
}

/** What the helper answers: the numbers of each picture, or that it cannot. */
export type Unpacked = Record<Name, Uint8ClampedArray> | null

let fetched: MapFiles | null = null

/**
 * The pictures of the map as numbers. A helper beside the game fetches and
 * unpacks them, because that takes most of a second, in which the game would
 * stand still.
 */
function pictures(): Promise<Record<Name, Uint8ClampedArray>> {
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
    // The helper lives in another folder than the page.
    worker.postMessage(
      IMAGES.map((name) => new URL(`map/${name}.png`, document.baseURI).href),
    )
  })
}

/**
 * Fetches the map while the title is still shown, so that nobody waits for it
 * after the tap. If it fails, the map fetches its files itself, and says so if
 * that fails too.
 */
export async function fetchAhead(): Promise<void> {
  try {
    const answer = await fetch('map/world.json')
    if (!answer.ok) return
    const [world, pixels] = await Promise.all([
      answer.json() as Promise<unknown>,
      pictures(),
    ])
    fetched = { world, pixels }
  } catch {
    // The map tries again.
  }
}

/** What is there already, or null while it is on its way or after it failed. */
export const fetchedAhead = () => fetched
