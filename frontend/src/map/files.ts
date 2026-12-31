/** The pictures of the map that are fetched with it. */
export const IMAGES = ['land', 'edges', 'walks', 'height'] as const

/** The map as it comes from the server. */
export interface MapFiles {
  world: unknown
  images: Record<(typeof IMAGES)[number], HTMLImageElement>
}

let fetched: MapFiles | null = null

async function picture(name: string): Promise<HTMLImageElement> {
  const answer = await fetch(`map/${name}.png`)
  if (!answer.ok) throw new Error(`map/${name}.png: ${answer.status}`)
  const image = new Image()
  image.src = URL.createObjectURL(await answer.blob())
  await image.decode()
  return image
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
    const [world, ...images] = await Promise.all([
      answer.json() as Promise<unknown>,
      ...IMAGES.map(picture),
    ])
    fetched = {
      world,
      images: Object.fromEntries(
        IMAGES.map((name, i) => [name, images[i]]),
      ) as MapFiles['images'],
    }
  } catch {
    // The map tries again.
  }
}

/** What is there already, or null while it is on its way or after it failed. */
export const fetchedAhead = () => fetched
