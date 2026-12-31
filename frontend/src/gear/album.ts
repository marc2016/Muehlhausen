import { recall, remember } from '../storage'

/** A picture that the player took. */
export interface Photo {
  /** When, in milliseconds; it also names the picture. */
  at: number
  text: string
  /** The picture itself as a data address. */
  src: string
}

/** So many pictures are kept. */
export const MOST = 20

const isPhoto = (value: unknown): value is Photo => {
  const photo = value as Photo | null
  return (
    typeof photo?.at === 'number' &&
    typeof photo.text === 'string' &&
    typeof photo.src === 'string' &&
    photo.src.startsWith('data:image/')
  )
}

/** The pictures of a player, the newest first. They stay in this browser. */
export class Album {
  photos: Photo[] = []
  private readonly key: string

  constructor(account: number | null) {
    this.key = account === null ? 'album' : `album.${account}`
    try {
      const kept: unknown = JSON.parse(recall(this.key) ?? '[]')
      if (Array.isArray(kept)) this.photos = kept.filter(isPhoto)
    } catch {
      // Damaged: the album begins anew.
    }
  }

  /** Returns whether the picture will still be there after a reload. */
  add(photo: Photo): boolean {
    this.photos = [photo, ...this.photos].slice(0, MOST)
    // Where the browser has too little room, the oldest give way.
    let kept = this.photos.length
    while (kept && !this.keep(this.photos.slice(0, kept))) kept--
    if (kept) this.photos.length = kept
    return kept > 0
  }

  remove(photo: Photo) {
    this.photos = this.photos.filter((one) => one !== photo)
    this.keep(this.photos)
  }

  private keep(photos: Photo[]) {
    return remember(this.key, JSON.stringify(photos))
  }
}

const ANIMALS: Record<string, string> = {
  cow: 'Kuh',
  horse: 'Pferd',
  dog: 'Hund',
  cat: 'Katze',
  mouse: 'Maus',
  stag: 'Hirsch',
  doe: 'Reh',
  fawn: 'Rehkitz',
  frog: 'Frosch',
  duck: 'Ente',
  hare: 'Hase',
  squirrel: 'Eichhörnchen',
  sparrow: 'Spatz',
  blackbird: 'Amsel',
  robin: 'Rotkehlchen',
  tit: 'Meise',
  crow: 'Krähe',
}

/** What a picture shows, by the names of the looks of all that is on it. */
export function caption(looks: string[], street: string): string {
  const seen = new Set(
    looks.map((look) => ANIMALS[/^[a-z]+/.exec(look)?.[0] ?? '']),
  )
  seen.delete(undefined as unknown as string)
  return [...[...seen].slice(0, 3), street].join(', ')
}
