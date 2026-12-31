import type { Fields } from '../farm/fields'
import { foodIcon } from '../camp/food'
import type { Deed } from '../camp/camping'
import type { Canvas, SeasonName } from '../map/art'
import { type GameMap, M } from '../map/map'
import type { Walker } from '../map/player'
import type { Marks } from '../marks/marks'
import type { Game } from '../play/game'
import { addFood, eat, type Food, FOODS } from '../play/pantry'
import type { Effect } from '../sound/effects'
import { type Beer, BEER_NAMES, isBeer } from './beer'

/** What gathering and giving away needs from the village. */
export interface Surroundings {
  map: Pick<GameMap, 'world' | 'cover'>
  man: Walker
  marks: Marks
  fields: Pick<Fields, 'at'>
  season(): SeasonName
  game(): Game
  keep(): void
  /** Takes something in hand, or nothing. */
  hold(beer: Beer | null): void
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
}

/** So much of each ingredient is gathered; whoever wants more goes to the shop. */
export const MOST = 12
/** Milliseconds until a place gives something again. */
const AGAIN = 5 * 60_000
/** From so far away one reaches a hop pole, the water of a spring, and a beer. */
const POLE = 20
const SPRING = 38
const GLASS = 18
/** Harvested corn leaves a gap of this size. */
const GAP = 14
/** Two beers stand at least this far apart; the server takes closer ones for the same. */
const APART = 5
/** The server takes two changes only with a pause between them. */
const PAUSE = 300

const far = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y)

/** Ingredients for beer out in the village, and beer that is put down for others. */
export class Gathering {
  private readonly around: Surroundings
  private readonly now: () => number
  private readonly poles: { x: number; y: number }[]
  private readonly springs: { x: number; y: number }[]
  private used: { x: number; y: number; what: string; again: number }[] = []
  /** Beers that were taken, until the server has confirmed it. */
  private readonly taken = new Set<number>()
  private next = 0

  constructor(around: Surroundings, now: () => number = Date.now) {
    this.around = around
    this.now = now
    const all = (name: string, up = 0) =>
      around.map.world.things
        .filter(([kind]) => kind === name)
        .map(([, x, y]) => ({ x: x * M, y: y * M - up }))
    this.poles = all('hop_pole')
    // The thing is the ring of stones; its foot lies below the water.
    this.springs = all('spring', 21)
  }

  /** What can be done here with the hands. */
  deeds(): Deed[] {
    const { around } = this,
      { man, map, fields } = around,
      season = around.season(),
      deeds: Deed[] = []
    this.used = this.used.filter(({ again }) => again > this.now())
    const beer = this.beer(man, GLASS)
    if (beer)
      deeds.push({ label: 'Bier nehmen', run: () => this.take(beer.id) })
    const pole = this.poles.find((one) => far(one, man) < POLE)
    if (
      pole &&
      (season === 'sommer' || season === 'herbst') &&
      this.free('hops', pole, 1)
    )
      deeds.push({
        label: 'Hopfen pflücken',
        run: () => this.gather('hops', pole, { hops: 2 }, 'grass'),
      })
    const spring = this.springs.find((one) => far(one, man) < SPRING)
    if (spring && this.room('water'))
      deeds.push({
        label: 'Wasser holen',
        run: () => this.gather('', spring, { water: 4 }, 'splash'),
      })
    if (
      season === 'sommer' &&
      map.cover(man.x, man.y) === 'wheat' &&
      fields.at(man.x, man.y).soil === 'none' &&
      this.free('barley', man, GAP)
    )
      deeds.push({
        label: 'Ähren ernten',
        run: () =>
          this.gather('barley', { ...man }, { barley: 1, wheat: 1 }, 'grass'),
      })
    return deeds
  }

  /** The beer in hand, which can be put down for others. */
  get inHand(): Beer | null {
    const { device, pantry } = this.around.game()
    return isBeer(device) && pantry?.[device] ? device : null
  }

  private room(food: Food) {
    return (this.around.game().pantry?.[food] ?? 0) < MOST
  }

  private free(food: Food, at: { x: number; y: number }, gap: number) {
    return (
      this.room(food) &&
      !this.used.some((one) => one.what === food && far(one, at) < gap)
    )
  }

  private gather(
    what: string,
    { x, y }: { x: number; y: number },
    foods: Partial<Record<Food, number>>,
    effect: Effect,
  ) {
    const { around } = this,
      game = around.game(),
      all = Object.entries(foods) as [Food, number][]
    if (what) this.used.push({ x, y, what, again: this.now() + AGAIN })
    for (const [food, n] of all)
      addFood(
        game,
        food,
        Math.max(0, Math.min(n, MOST - (game.pantry?.[food] ?? 0))),
      )
    around.keep()
    around.sound(effect)
    around.say(
      `Für dein Bier: ${all.map(([food]) => `${FOODS[food]} ${game.pantry![food]}`).join(', ')}.`,
      foodIcon(all[0][0]),
    )
  }

  /** The nearest beer that stands around. */
  beer(at: { x: number; y: number }, reach: number) {
    return this.around.marks
      .all()
      .filter(({ id, kind }) => kind === 'beer' && !this.taken.has(id))
      .filter((mark) => far(mark, at) < reach)
      .sort((a, b) => far(a, at) - far(b, at))[0]
  }

  take(id: number) {
    const { around } = this,
      mark = around.marks.all().find((one) => one.id === id),
      name = mark && BEER_NAMES[mark.sort]
    if (!name || this.taken.has(id) || this.now() < this.next) return
    this.next = this.now() + PAUSE
    this.taken.add(id)
    around.marks.add('taken', mark.x, mark.y)
    addFood(around.game(), name)
    around.keep()
    around.sound('clink')
    around.say(`${FOODS[name]} genommen. Zum Wohl!`, foodIcon(name))
  }

  /** Puts the beer in hand down: beside the player, or at a certain place. */
  putDown(at?: { x: number; y: number }) {
    const { around } = this,
      { man } = around,
      game = around.game(),
      beer = game.device
    if (!isBeer(beer) || this.now() < this.next) return
    const place = at ?? {
      x: Math.round(man.x + (man.side === 1 ? -11 : 11)),
      y: Math.round(man.y + 1),
    }
    if (this.beer(place, APART))
      return around.say('Hier steht schon ein Bier. Geh ein Stück weiter.')
    const left = eat(game, beer)
    if (left === null) return
    this.next = this.now() + PAUSE
    around.marks.add('beer', place.x, place.y, BEER_NAMES.indexOf(beer))
    if (left) around.keep()
    else around.hold(null)
    around.sound('clink')
    around.say('Bier hingestellt. Wer mag, darf es nehmen.', foodIcon(beer))
  }
}
