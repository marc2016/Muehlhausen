/** A name to be shown: its middle and its lower edge, in pixels of the page. */
export interface NameAt {
  id: number | 'own'
  name: string
  x: number
  y: number
}

/** The height of a tag, and the room between two, in pixels of the page. */
const HIGH = 13
const GAP = 1
/** More hidden tags than this are thrown away. */
const KEPT = 80

/**
 * The lower edges of the tags once none covers another. The first keeps its
 * place, and the later ones move up, so two in one vehicle stand in two rows.
 */
export function stack(
  tags: { x: number; y: number; wide: number }[],
  high = HIGH,
) {
  const placed: { x: number; y: number; wide: number }[] = []
  for (const { x, y: wanted, wide } of tags) {
    let y = wanted
    const covered = () =>
      placed.find(
        (other) =>
          Math.abs(other.x - x) < (other.wide + wide) / 2 + GAP &&
          Math.abs(other.y - y) < high + GAP,
      )
    for (let other = covered(); other; other = covered())
      y = other.y - high - GAP
    placed.push({ x, y, wide })
  }
  return placed.map(({ y }) => y)
}

interface Tag {
  box: HTMLElement
  name: string
  wide: number
  moved: string
}

/**
 * The names above the players. They are HTML and not part of the picture: so they
 * keep their size when the view goes out, and night, rain and snow stay below them.
 */
export class Names {
  private readonly layer = document.createElement('div')
  private readonly tags = new Map<NameAt['id'], Tag>()
  /** Those of the tags that are to be seen. */
  private readonly shown = new Set<NameAt['id']>()
  /** How wide each name is; asking the page takes long. */
  private readonly widths = new Map<string, number>()

  /** `game` is the box of the canvas; menus and displays lie above it. */
  constructor(game: HTMLElement) {
    this.layer.className = 'names'
    game.append(this.layer)
  }

  /** Shows these names and no others. */
  show(all: NameAt[]) {
    const gone = new Set(this.shown)
    for (const { id, name } of all) {
      gone.delete(id)
      const tag = this.tags.get(id)
      if (tag?.name !== name) this.write(id, name)
      else if (!this.shown.has(id)) tag.box.style.visibility = ''
      this.shown.add(id)
    }
    // Whoever leaves the picture comes back soon: the tag is kept and only
    // hidden, because a new one makes the browser lay out the whole page.
    for (const id of gone) {
      this.tags.get(id)!.box.style.visibility = 'hidden'
      this.shown.delete(id)
    }
    if (this.tags.size > KEPT)
      for (const [id, { box }] of this.tags)
        if (!this.shown.has(id)) {
          box.remove()
          this.tags.delete(id)
        }
    const rows = stack(
      all.map(({ id, x, y }) => ({ x, y, wide: this.tags.get(id)!.wide })),
    )
    const whole = (value: number) =>
      Math.round(value * devicePixelRatio) / devicePixelRatio
    all.forEach(({ id, x }, i) => {
      const tag = this.tags.get(id)!,
        moved = `translate(${whole(x - tag.wide / 2)}px, ${whole(rows[i] - HIGH)}px)`
      if (moved === tag.moved) return
      tag.moved = moved
      tag.box.style.transform = moved
    })
  }

  remove() {
    this.layer.remove()
    this.tags.clear()
    this.shown.clear()
  }

  private write(id: NameAt['id'], name: string) {
    let tag = this.tags.get(id)
    if (!tag) {
      const box = document.createElement('span')
      this.layer.append(box)
      this.tags.set(id, (tag = { box, name, wide: 0, moved: '' }))
    }
    // Players choose their names, so they must never be read as HTML.
    tag.box.textContent = tag.name = name
    tag.box.style.visibility = ''
    let wide = this.widths.get(name)
    if (wide === undefined) this.widths.set(name, (wide = tag.box.offsetWidth))
    tag.wide = wide
  }
}
