import type { Canvas } from '../map/art'
import { foodIcon } from '../camp/food'
import type { GameMap, Item } from '../map/map'
import type { Game } from '../play/game'
import { addFood, addSupply, FOODS, SUPPLIES } from '../play/pantry'
import { PIXELS } from '../play/goods'
import type { Spot } from '../play/spots'
import { picture } from '../play/things'
import type { Effect } from '../sound/effects'
import { bed, can, drops, plant } from './patchArt'
import { BED, DAYS, PLANTS, ROWS, type RowSaved, type Vegetable } from './rows'

/** So far beside the bed one still reaches it. */
const REACH = 10
/** So long the watering can is seen, in seconds. */
const WATERING = 1.2

interface Surroundings {
  game(): Game
  keep(): void
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
  /** The day in the village, counted from 1970. */
  today(): number
}

interface Deed {
  label: string
  run(): void
}

const nameOf = (what: Vegetable) =>
  what === 'pumpkins' ? 'Kürbisse' : FOODS[what]
const iconOf = (what: Vegetable) =>
  what === 'pumpkins'
    ? picture({ name: what, pixels: PIXELS[what] })
    : foodIcon(what)

/** The patch of the player. Everybody has one of their own in the same place. */
export class Patch {
  /** The middle of the back edge of the bed, which begins in front of its sign. */
  readonly at: Spot | null
  private readonly around: Surroundings
  private readonly now: () => number
  /** Where water is poured, and for how many seconds still. */
  private pouring: (Spot & { left: number }) | null = null
  private readonly ids = new Map<string, object>()

  constructor(
    map: Pick<GameMap, 'patch'>,
    around: Surroundings,
    now: () => number = Date.now,
  ) {
    this.around = around
    this.now = now
    this.at = map.patch
  }

  /** How far a row has grown, from 0 to `DAYS`, or null if nothing grows there. */
  grown(row: number): number | null {
    const saved = this.saved(row)
    if (!saved) return null
    const today = this.around.today()
    return Math.min(DAYS, saved.watered.filter((day) => day < today).length)
  }

  wet(row: number) {
    return !!this.saved(row)?.watered.includes(this.around.today())
  }

  /** What can be done on foot with the nearest row. */
  deeds(man: Spot): Deed[] {
    const row = this.near(man)
    if (row === null) return []
    const grown = this.grown(row)
    if (grown === null)
      return [{ label: `${nameOf(ROWS[row])} säen`, run: () => this.sow(row) }]
    if (grown === DAYS) return [{ label: 'Ernten', run: () => this.reap(row) }]
    return this.wet(row)
      ? []
      : [{ label: 'Gießen', run: () => this.water(row, man) }]
  }

  /** `rain` tells whether it rains, which waters all rows. */
  update(seconds: number, rain: boolean) {
    if (this.pouring && (this.pouring.left -= seconds) <= 0) this.pouring = null
    if (!rain || !this.at) return
    const dry = ROWS.map((_, row) => row).filter((row) => this.thirsty(row))
    for (const row of dry) this.drink(row)
    if (dry.length) this.around.keep()
  }

  /** The pictures of the patch. */
  items(
    view: { x: number; y: number; w: number; h: number },
    snow: boolean,
  ): Item[] {
    const { at, pouring } = this
    if (
      !at ||
      at.x + BED.w < view.x ||
      at.x - BED.w > view.x + view.w ||
      at.y + BED.h < view.y ||
      at.y - 20 > view.y + view.h
    )
      return []
    const items: Item[] = [],
      add = (id: string, c: Canvas, x: number, foot: number, base = foot) => {
        if (!this.ids.has(id)) this.ids.set(id, {})
        items.push({
          id: this.ids.get(id)!,
          c,
          x: Math.round(x - c.w / 2),
          y: Math.round(foot - c.h),
          base,
        })
      },
      wet = ROWS.map((_, row) => this.wet(row))
    // All who walk over the bed are in front of it.
    add('bed', bed(wet, snow), at.x, at.y + BED.h, at.y)
    ROWS.forEach((what, row) => {
      const grown = this.grown(row)
      if (grown === null) return
      for (let n = 0; n < PLANTS; n++) {
        const { x, y } = this.place(row, n)
        add(`${row}-${n}`, plant(what, grown), x, y + 2, y)
      }
    })
    if (pouring) {
      const { x, y, left } = pouring
      add('can', can(), x, y - 9, y + 1)
      add('drops', drops(Math.floor(left * 8) % 2), x - 10, y + 2, y + 1)
    }
    return items
  }

  private place(row: number, n: number): Spot {
    const { x, y } = this.at!
    return {
      x: x + (n - (PLANTS - 1) / 2) * BED.plant,
      y: y + 15 + row * BED.row,
    }
  }

  /** The row that is nearest to somebody at the bed. */
  private near({ x, y }: Spot): number | null {
    const { at } = this
    if (
      !at ||
      Math.abs(x - at.x) > BED.w / 2 + REACH ||
      y < at.y - REACH ||
      y > at.y + BED.h + REACH
    )
      return null
    const row = Math.round((y - at.y - 15) / BED.row)
    return Math.max(0, Math.min(ROWS.length - 1, row))
  }

  private sow(row: number) {
    if (this.saved(row)) return
    const { around } = this,
      game = around.game(),
      rows = (game.patch ??= ROWS.map(() => null))
    rows[row] = { sown: this.now(), watered: [] }
    around.keep()
    around.sound('strew')
    around.say(
      `${nameOf(ROWS[row])} gesät. Jetzt noch gießen.`,
      iconOf(ROWS[row]),
    )
  }

  private water(row: number, man: Spot) {
    if (!this.thirsty(row)) return
    const { around } = this
    this.drink(row)
    this.pouring = { x: man.x - 15, y: man.y, left: WATERING }
    around.keep()
    around.sound('pour')
    const days = DAYS - this.saved(row)!.watered.length
    around.say(
      days
        ? `Gegossen. Noch an ${days} ${days > 1 ? 'Tagen' : 'Tag'} gießen, dann ist es bald reif.`
        : 'Gegossen. Morgen kannst du ernten!',
    )
  }

  private reap(row: number) {
    const saved = this.saved(row)
    if (!saved || this.grown(row) !== DAYS) return
    const { around } = this,
      game = around.game(),
      what = ROWS[row]
    saved.reaped = true
    let count: number
    if (what === 'pumpkins') {
      addSupply(game, what, PLANTS)
      count = game.supplies![what]!
    } else {
      addFood(game, what, PLANTS)
      count = game.pantry![what]!
    }
    around.keep()
    around.sound('thanks')
    around.say(
      `${PLANTS} Mal ${what === 'pumpkins' ? SUPPLIES[what] : FOODS[what]} geerntet! Du hast jetzt ${count}.`,
      iconOf(what),
    )
  }

  private drink(row: number) {
    this.saved(row)!.watered.push(this.around.today())
  }

  private thirsty(row: number) {
    const grown = this.grown(row)
    return grown !== null && grown < DAYS && !this.wet(row)
  }

  /** What grows in a row. */
  private saved(row: number): RowSaved | null {
    const saved = this.around.game().patch?.[row]
    return saved && !saved.reaped ? saved : null
  }
}
