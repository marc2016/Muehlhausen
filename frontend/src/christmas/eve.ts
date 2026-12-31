import type { Canvas } from '../map/art'
import type { Lamp } from '../map/darkness'
import type { Brush } from '../map/fireworks'
import type { Item } from '../map/map'
import { parcel } from '../map/sleigh'
import type { Game, PresentsSaved } from '../play/game'
import type { Spot } from '../play/spots'
import type { Effect } from '../sound/effects'
import type { Task } from '../todo/todo'
import type { Vehicle } from '../vehicles/parked'
import { SLEIGH, SLEIGH_CRAFT } from '../vehicles/sleigh'

/** For so many seconds everybody may fly who has found all presents. */
export const FLIGHT = 300
/** With less than this left, nobody gets in again. */
const REST = 5
/** From this many units a present is picked up. */
const TOUCH = 10
/** So many seconds after the game began Father Christmas asks for help. */
const ASKS = 4
/** What is said when so many seconds are left. */
const WARNINGS: [left: number, text: string][] = [
  [60, 'Noch eine Minute Flugzeit.'],
  [10, 'Gleich ist die Flugzeit um. Der Schlitten landet dann von selbst.'],
]
/** So close to its place, in units, it only hovers there. */
const NEAR = 14
/** If the sleigh has found no place to land for so long, the player is put down. */
const LOST = 40
/** The list names a place up to so many units beside the present. */
const VAGUE = 90
/** The bells ring once in so many seconds. */
const BELLS = 0.52

/** What Christmas Eve needs of the village. */
export interface Village {
  man: Spot
  fleet: {
    readonly sleigh: Vehicle | null
    readonly driven: Vehicle | null
    readonly ridden: Vehicle | null
    bringSleigh(x: number, y: number): void
    takeSleigh(): void
    stop(): void
  }
  /** Is Father Christmas away, and may he come for his sleigh? */
  santa: {
    readonly doing: unknown
    depart(x: number, y: number, way: 1 | -1): void
  }
  game(): Game
  keep(): void
  /** Is it Christmas Eve, and which year is it? */
  today(): { eve: boolean; year: number }
  /** Where the presents lie in a year. */
  spots(year: number): Spot[]
  /** Free ground for the sleigh around a place, also right below it. */
  place(at: Spot, below?: true): Spot | null
  street(x: number, y: number): string
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
}

/** Whoever finds the lost presents on Christmas Eve may fly the sleigh. */
export class ChristmasEve {
  private readonly village: Village
  private known: { year: number; spots: Spot[] } | null = null
  /** For how long the game has run, and when to look for a place again. */
  private time = 0
  private next = 0
  private asked = false
  private flew = false
  private ring = 0
  /** Where the sleigh lands by itself once the time is over, and for how long it tries. */
  private goal: Spot | null = null
  private landing = 0
  /** Has it begun to go down there? */
  private tried = false
  private sparks: { x: number; y: number; age: number; gold: boolean }[] = []
  private dust = 0

  constructor(village: Village) {
    this.village = village
  }

  private spots(year: number) {
    if (this.known?.year !== year)
      this.known = { year, spots: this.village.spots(year) }
    return this.known.spots
  }

  /** What the player has done this year. */
  private saved(year: number): PresentsSaved {
    const { presents } = this.village.game()
    return presents?.year === year ? presents : { year, found: [], flown: 0 }
  }

  /** Those that still lie around, by their numbers. */
  private left(year: number): { n: number; spot: Spot }[] {
    const { found } = this.saved(year)
    return this.spots(year).flatMap((spot, n) =>
      found.includes(n) ? [] : [{ n, spot }],
    )
  }

  /** Does the player sit in the sleigh? */
  get flying() {
    const { driven, sleigh } = this.village.fleet
    return !!sleigh && driven === sleigh
  }

  /** Is the sleigh with the player, so that Father Christmas cannot fly it? */
  get lent() {
    return !!this.village.fleet.sleigh
  }

  /** Call it for every frame, after the player has moved. */
  update(seconds: number) {
    const { village } = this,
      { eve, year } = village.today()
    this.time += seconds
    if (this.flying) return this.fly(seconds)
    this.goal = null
    this.landing = 0
    if (this.flew || (village.fleet.sleigh && !this.waits(eve, year)))
      return this.goodbye(this.waits(eve, year))
    if (!eve) return
    if (this.left(year).length) this.search(year)
    else if (this.waits(eve, year) && !village.fleet.sleigh) this.bring()
  }

  /** May the player still fly today? */
  private waits(eve: boolean, year: number) {
    return (
      eve && !this.left(year).length && this.saved(year).flown < FLIGHT - REST
    )
  }

  private search(year: number) {
    const { man, fleet, game, keep, say, sound } = this.village,
      left = this.left(year)
    if (!this.asked && this.time > ASKS) {
      this.asked = true
      say(
        `Ho ho ho! Ich habe ${this.spots(year).length} Geschenke im Dorf verloren. Wer alle findet, darf meinen Schlitten fliegen!`,
        parcel(2),
      )
    }
    if (fleet.ridden) return
    const here = left.find(
      ({ spot }) => Math.hypot(spot.x - man.x, spot.y - man.y) < TOUCH,
    )
    if (!here) return
    const saved = this.saved(year)
    game().presents = { ...saved, found: [...saved.found, here.n] }
    this.asked = true
    keep()
    sound('find')
    const rest = left.length - 1
    say(
      rest
        ? `Geschenk gefunden! ${rest === 1 ? 'Eins fehlt' : `${rest} fehlen`} noch.`
        : 'Alle Geschenke gefunden! Der Weihnachtsmann bringt dir seinen Schlitten.',
      parcel(here.n),
    )
  }

  private bring() {
    const { village } = this
    // First he finishes his own round.
    if (this.time < this.next || village.santa.doing || village.fleet.ridden)
      return
    this.next = this.time + 2
    const at = village.place(village.man)
    if (!at) return
    village.fleet.bringSleigh(at.x, at.y)
    village.sound('hoho', 0.6)
    village.say(
      `Ho ho ho! Mein Schlitten steht in deiner Nähe, siehe Karte. Du darfst ${this.minutes} damit fliegen.`,
    )
  }

  /** How long the player may still fly, in words. */
  private get minutes() {
    const { flown } = this.saved(this.village.today().year),
      left = Math.ceil((FLIGHT - flown) / 60)
    return left === 1 ? 'eine Minute' : `${left} Minuten`
  }

  private fly(seconds: number) {
    const { fleet, game, say, sound } = this.village,
      sleigh = fleet.sleigh!,
      { presents } = game()
    this.flew = true
    if (!presents) return
    if (!sleigh.high) {
      // From here on it waits where it landed last.
      const { x, y, angle } = sleigh
      sleigh.home = { x, y, angle }
    } else {
      const before = FLIGHT - presents.flown
      presents.flown = Math.min(FLIGHT, presents.flown + seconds)
      const left = FLIGHT - presents.flown
      for (const [at, text] of WARNINGS)
        if (before > at && left <= at) say(text)
      this.ring -= seconds
      if (this.ring < 0) {
        this.ring = BELLS
        sound('jingle', 0.3)
      }
    }
    if (presents.flown >= FLIGHT) this.land(sleigh, seconds)
  }

  /** The time is over: the sleigh looks for the nearest place and lands there. */
  private land(sleigh: Vehicle, seconds: number) {
    const { fleet, place, man } = this.village
    if (!sleigh.high) return fleet.stop()
    this.landing += seconds
    if (this.landing > LOST) return fleet.takeSleigh()
    if (!sleigh.aloft) return
    if (!this.goal && this.time >= this.next) {
      this.next = this.time + 1
      this.goal = place(sleigh, true)
      this.tried = false
    }
    const { goal } = this
    if (!goal) return
    const dx = goal.x - sleigh.x,
      dy = goal.y - sleigh.y,
      far = Math.hypot(dx, dy)
    if (far > NEAR || sleigh.speed) return
    // The last steps it hovers, and the player with it.
    const by = Math.min(1, (20 * seconds) / (far || 1))
    man.x = sleigh.x += dx * by
    man.y = sleigh.y += dy * by
    if (far > 1) return
    // Something has got in the way below.
    if (this.tried) this.goal = null
    else fleet.stop()
    this.tried = true
  }

  /** Where the sleigh flies by itself, or null while the player steers. */
  get steers(): { x: number; y: number } | null {
    const { fleet, today } = this.village,
      { sleigh } = fleet
    if (!this.flying || this.saved(today().year).flown < FLIGHT) return null
    if (!this.goal) return { x: 0, y: 0 }
    const dx = this.goal.x - sleigh!.x,
      dy = this.goal.y - sleigh!.y,
      far = Math.hypot(dx, dy)
    if (far < NEAR) return { x: 0, y: 0 }
    const push = Math.max(0.2, Math.min(1, Math.sqrt(300 * far) / SLEIGH.speed))
    return { x: (dx / far) * push, y: (dy / far) * push }
  }

  /** The player got out: he comes for the sleigh, unless they may fly again. */
  private goodbye(again: boolean) {
    const { fleet, santa, say, keep } = this.village,
      { sleigh } = fleet
    this.flew = false
    keep()
    if (again) {
      if (sleigh) say(`Du darfst noch ${this.minutes} fliegen.`)
      return
    }
    if (!sleigh) return
    santa.depart(sleigh.x, sleigh.y + 3, Math.cos(sleigh.angle) < 0 ? -1 : 1)
    fleet.takeSleigh()
    say('Danke für deine Hilfe! Frohe Weihnachten!')
  }

  /** What there is to do, for the list. */
  tasks(): Task[] {
    const { village } = this,
      { eve, year } = village.today(),
      { sleigh } = village.fleet
    if (sleigh && !this.flying && this.waits(eve, year))
      return [
        {
          id: `sleigh-${year}`,
          title: 'Schlitten fliegen',
          text: `Der Schlitten wartet auf dich. Flugzeit: ${this.minutes}.`,
          at: { x: sleigh.x, y: sleigh.y + 24 },
        },
      ]
    const left = eve ? this.left(year) : []
    if (!left.length) return []
    const { man } = village,
      far = ({ spot }: { spot: Spot }) =>
        Math.hypot(spot.x - man.x, spot.y - man.y),
      { n, spot } = left.reduce((a, b) => (far(b) < far(a) ? b : a)),
      turn = n * 2.4,
      street = village.street(spot.x, spot.y)
    return [
      {
        id: `presents-${year}`,
        title: 'Verlorene Geschenke',
        text: `${this.saved(year).found.length} von ${this.spots(year).length} gefunden. ${street ? `Das nächste liegt nahe ${street}` : 'Das nächste liegt abseits der Straßen'}.`,
        at: {
          x: Math.round(spot.x + Math.cos(turn) * VAGUE),
          y: Math.round(spot.y + Math.sin(turn) * VAGUE),
        },
      },
    ]
  }

  private *seen(view: { x: number; y: number; w: number; h: number }) {
    const { eve, year } = this.village.today()
    if (!eve) return
    for (const one of this.left(year)) {
      const { x, y } = one.spot
      if (
        x > view.x - 20 &&
        x < view.x + view.w + 20 &&
        y > view.y - 20 &&
        y < view.y + view.h + 20
      )
        yield one
    }
  }

  /** The presents in this part of the map. */
  items(view: { x: number; y: number; w: number; h: number }): Item[] {
    return [...this.seen(view)].map(({ n, spot }) => {
      const c = parcel(n)
      return {
        id: spot,
        c,
        x: spot.x - c.w / 2,
        y: spot.y + 2 - c.h,
        base: spot.y,
      }
    })
  }

  /** In the dark the presents shimmer a little. */
  lamps(view: { x: number; y: number; w: number; h: number }): Lamp[] {
    return [...this.seen(view)].map(({ spot }) => ({
      x: spot.x,
      y: spot.y - 3,
      size: 22,
      strength: 0.45,
    }))
  }

  /** Glitter behind the sleighs, and a star that twinkles on each present. */
  draw(
    brush: Brush,
    seconds: number,
    sleighs: Iterable<Vehicle>,
    view: { x: number; y: number; w: number; h: number },
  ) {
    this.dust += seconds
    const grains = Math.floor(this.dust / 0.03)
    this.dust -= grains * 0.03
    for (const { x, y, angle, high = 0 } of sleighs) {
      const way = Math.cos(angle) < 0 ? -1 : 1
      // Not while it stands on the ground
      if (high > SLEIGH_CRAFT.high * 0.2)
        for (let i = 0; i < grains; i++)
          this.sparks.push({
            x: x - way * (SLEIGH.length / 2 - Math.random() * 34),
            y: y - high - Math.random() * 12,
            age: 0,
            gold: Math.random() < 0.6,
          })
    }
    for (const s of this.sparks) {
      s.age += seconds
      s.y += seconds * 9
      const left = 1 - s.age / 1.4
      if (left > 0 && Math.floor(s.age * 12 + s.x) % 4)
        brush(
          s.x,
          s.y,
          left > 0.5 ? 1.5 : 1,
          s.gold ? 0xffc83c : 0xffffff,
          left,
        )
    }
    this.sparks = this.sparks.filter(({ age }) => age < 1.4)
    for (const { n, spot } of this.seen(view)) {
      const t = (this.time + n * 0.7) % 2.4
      if (t > 0.6) continue
      const long = Math.sin((t / 0.6) * Math.PI) * 3
      for (let a = 0; a <= long; a += 0.5)
        for (const [dx, dy] of [
          [a, 0],
          [-a, 0],
          [0, a],
          [0, -a],
        ])
          brush(spot.x + 3 + dx, spot.y - 6 + dy, 0.5, 0xffffff, 0.95)
    }
  }
}
