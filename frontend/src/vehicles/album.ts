import type { Picture } from './model'

/** Pictures that nobody has seen for longest leave beyond this many bytes. */
export const MOST = 16 * 1024 * 1024

const bytesOf = ({ canvas }: Picture) => canvas.width * canvas.height * 4

/** Keeps the pictures of vehicles that were drawn last, since drawing one takes long. */
export class Album {
  private readonly pictures = new Map<
    string,
    { picture: Picture; seen: number }
  >()
  private frame = 0
  bytes = 0

  /** A new frame begins; what is seen in it stays, however much that is. */
  next() {
    this.frame++
  }

  has(key: string) {
    return this.pictures.has(key)
  }

  get(key: string, draw: () => Picture): Picture {
    let entry = this.pictures.get(key)
    if (entry) this.pictures.delete(key)
    else {
      entry = { picture: draw(), seen: 0 }
      this.bytes += bytesOf(entry.picture)
    }
    entry.seen = this.frame
    this.pictures.set(key, entry)
    for (const [old, { picture, seen }] of this.pictures) {
      if (this.bytes <= MOST || seen >= this.frame - 1) break
      this.pictures.delete(old)
      this.bytes -= bytesOf(picture)
    }
    return entry.picture
  }
}
