import type { FlowerName } from '../map/plants'
import type { Game } from '../play/game'
import { recall, remember } from '../storage'

/**
 * The flowers one can pick. Messages name them by their place here, so new ones belong at
 * the end. Long names may be parted at the soft hyphen on small screens.
 */
export const FLOWERS: Record<FlowerName, string> = {
  daisy: 'Gänse\u00adblümchen',
  dandelion: 'Löwenzahn',
  buttercup: 'Butter\u00adblume',
  clover: 'Klee',
  cowparsley: 'Wiesen\u00adkerbel',
  yarrow: 'Schaf\u00adgarbe',
  poppy: 'Mohn',
  cornflower: 'Korn\u00adblume',
  camomile: 'Kamille',
  knapweed: 'Flocken\u00adblume',
  chicory: 'Wegwarte',
  loosestrife: 'Blut\u00adweiderich',
  marigold: 'Sumpf\u00addotter\u00adblume',
  daffodil: 'Narzisse',
  anemone: 'Busch\u00adwind\u00adröschen',
  goldenrod: 'Goldrute',
  aster: 'Aster',
  tulip: 'Tulpe',
  hyacinth: 'Hyazinthe',
  forgetmenot: 'Vergiss\u00admein\u00adnicht',
  lavender: 'Lavendel',
  phlox: 'Phlox',
  delphinium: 'Ritter\u00adsporn',
  marguerite: 'Margerite',
  coneflower: 'Sonnenhut',
  sunflower: 'Sonnen\u00adblume',
  dahlia: 'Dahlie',
  stonecrop: 'Fetthenne',
  christmasrose: 'Christrose',
  snowdrop: 'Schnee\u00adglöckchen',
}
const NUMBERS = Object.keys(FLOWERS) as FlowerName[]

export type Picked = Partial<Record<FlowerName, number>>

/** The bunches that the florist sells: the flower in it, and the months in which it is sold. */
export const BUNCHES = {
  tulips: ['tulip', 'Bund Tulpen', [12, 5]],
  daffodils: ['daffodil', 'Bund Narzissen', [2, 4]],
  marguerites: ['marguerite', 'Bund Margeriten', [5, 9]],
  lavenders: ['lavender', 'Bund Lavendel', [6, 8]],
  sunflowers: ['sunflower', 'Bund Sonnenblumen', [7, 10]],
  dahlias: ['dahlia', 'Bund Dahlien', [8, 10]],
  asters: ['aster', 'Bund Astern', [9, 11]],
  christmasRoses: ['christmasrose', 'Bund Christrosen', [11, 2]],
} as const satisfies Record<
  string,
  readonly [FlowerName, string, readonly [from: number, to: number]]
>
export type Bunch = keyof typeof BUNCHES
export const isBunch = (name: string): name is Bunch =>
  Object.hasOwn(BUNCHES, name)

/** Is a bunch sold in this month? */
export function inSeason(bunch: Bunch, clock: Date): boolean {
  const [, , [from, to]] = BUNCHES[bunch],
    month = clock.getUTCMonth() + 1
  return from <= to
    ? month >= from && month <= to
    : month >= from || month <= to
}

/** Puts the flowers of a bunch to those that were picked: enough for a bouquet. */
export function addBunch(game: Game, bunch: Bunch) {
  const flowers = (game.flowers ??= {}),
    [name] = BUNCHES[bunch]
  flowers[name] = (flowers[name] ?? 0) + LEAST
}

/** So many flowers make a bouquet. */
export const LEAST = 5
export const MOST = 12

/** What others see whose server does not tell which flowers are in a bouquet. */
const MIXED: readonly FlowerName[] = [
  'poppy',
  'marguerite',
  'cornflower',
  'buttercup',
  'knapweed',
  'camomile',
  'poppy',
]

export const isFlower = (name: unknown): name is FlowerName =>
  typeof name === 'string' && Object.hasOwn(FLOWERS, name)

export const toNumbers = (bouquet: readonly FlowerName[]) =>
  bouquet.map((name) => NUMBERS.indexOf(name))

export function fromNumbers(numbers?: readonly number[]) {
  const known = (numbers ?? []).map((n) => NUMBERS[n]).filter(isFlower)
  return known.length ? known : MIXED
}

/** How many loose flowers there are. */
export const loose = ({ flowers = {} }: Game) =>
  Object.values(flowers).reduce((sum, n) => sum + n, 0)

/** How many flowers are missing for a bouquet. */
export const missing = (game: Game) =>
  Math.max(0, LEAST - loose(game) - (game.bouquet?.length ?? 0))

/** Is there something new to bind? */
export const canBind = (game: Game) => loose(game) > 0 && !missing(game)

/** Binds what was picked, together with the flowers of the bouquet from before. */
export function bind(game: Game): boolean {
  if (!canBind(game)) return false
  const left: Picked = { ...game.flowers },
    bouquet: FlowerName[] = []
  for (const name of game.bouquet ?? []) left[name] = (left[name] ?? 0) + 1
  // One of each kind in turn, so that the bouquet is colourful.
  while (bouquet.length < MOST) {
    const kinds = NUMBERS.filter((name) => left[name])
    if (!kinds.length) break
    for (const name of kinds.slice(0, MOST - bouquet.length)) {
      bouquet.push(name)
      if (!--left[name]!) delete left[name]
    }
  }
  game.flowers = left
  game.bouquet = bouquet
  return true
}

/** Picked flowers bloom again after a day, and only so many are remembered. */
const DAY = 24 * 3_600_000
const KEPT = 600
const KEY = 'picked'

/** Where this player has picked flowers. Kept in the browser: it is no loss if it is lost. */
export class Gaps {
  private readonly now: () => number
  /** When a flower was picked, by its place. */
  private readonly gaps = new Map<number, number>()

  constructor(now: () => number = Date.now) {
    this.now = now
    try {
      const kept = JSON.parse(recall(KEY) ?? '[]') as unknown
      if (Array.isArray(kept))
        for (const gap of kept as unknown[])
          if (Array.isArray(gap) && gap.every(Number.isFinite))
            this.gaps.set(gap[0] as number, gap[1] as number)
    } catch {
      // Not written by this game.
    }
  }

  has(x: number, y: number) {
    const time = this.gaps.get(place(x, y))
    return time !== undefined && this.now() - time < DAY
  }

  add(x: number, y: number) {
    this.gaps.delete(place(x, y))
    this.gaps.set(place(x, y), this.now())
    const [oldest] = this.gaps.keys()
    if (this.gaps.size > KEPT) this.gaps.delete(oldest)
    remember(KEY, JSON.stringify([...this.gaps]))
  }
}

/** One number for a place; the map has fewer than 100,000 units in each direction. */
const place = (x: number, y: number) => y * 100_000 + x
