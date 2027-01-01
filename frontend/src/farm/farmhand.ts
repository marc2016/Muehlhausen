import { type Canvas, disc, hash, mk, outline, R } from '../map/art'
import { type GameMap, type Item, M } from '../map/map'
import type { Walker } from '../map/player'
import type { Spot } from '../play/spots'
import type { Effect } from '../sound/effects'
import type { Task } from '../todo/todo'
import type { Yard } from './yard'

/** From so far away things can be reached, in units; also over the fence of the pasture. */
const REACH = 46
/** Whoever goes further away than this puts down what they carry, in units. */
const LEAVES = 90 * M

/** Something to carry from one place of the farm to another. */
interface Chore {
  /** As the list says it. */
  title: string
  from: { kind: string; label: string }
  to: { kind: string; label: string }
  what: 'feed' | 'straw' | 'water'
  /** Said after it was picked up, and when it is done. */
  way: string
  thanks: string
  sound: Effect
}

/** Their places here are their numbers in saved games. */
const CHORES: readonly Chore[] = [
  {
    title: 'Raufe füllen',
    from: { kind: 'wrapped_bales', label: 'Futter aufladen' },
    to: { kind: 'hay_rack', label: 'Futter in die Raufe' },
    what: 'feed',
    way: 'Trag das Futter zur Raufe auf der Weide.',
    thanks: 'Die Kühe lassen es sich schmecken!',
    sound: 'munch',
  },
  {
    title: 'Stall einstreuen',
    from: { kind: 'straw_bales', label: 'Stroh tragen' },
    to: { kind: 'barn', label: 'Stroh ausstreuen' },
    what: 'straw',
    way: 'Trag das Stroh zum Tor der großen Scheune.',
    thanks: 'Jetzt haben es die Tiere weich!',
    sound: 'strew',
  },
  {
    title: 'Tränke füllen',
    from: { kind: 'water_tank', label: 'Eimer füllen' },
    to: { kind: 'trough', label: 'Wasser eingießen' },
    what: 'water',
    way: 'Trag den Eimer zur Tränke auf der Weide.',
    thanks: 'Die Tränke ist wieder voll!',
    sound: 'moo',
  },
]
/** The number of the hens in saved games; they are fed like everywhere else. */
const HENS = CHORES.length

interface Surroundings {
  /** Counts a chore and returns how many Taler there are for it. */
  pay(): number
  say(text: string): void
  sound(effect: Effect, volume?: number): void
}

const pictures = new Map<string, Canvas>()
function picture(what: Chore['what']): Canvas {
  let c = pictures.get(what)
  if (c) return c
  const [d, g] = mk(14, 11)
  if (what === 'water') {
    R(g, 2, 3, 10, 7, '#9aa2a8')
    R(g, 2, 3, 3, 7, '#c4cad0')
    R(g, 1, 2, 12, 2, '#dfe6ea')
    R(g, 2.5, 2.5, 9, 1, '#5fb0d0')
  } else {
    const tones =
      what === 'feed'
        ? ['#5f7a34', '#86a24a', '#a8c060']
        : ['#b8862c', '#dcb04c', '#f2d27c']
    disc(g, 7, 6, 6.5, 4.5, tones[1])
    for (let i = 0; i < 22; i++)
      R(g, 1 + hash(i, 1) * 10, 2 + hash(i, 2) * 7, 2.5, 0.5, tones[i % 3])
  }
  c = outline(d, '#3a2a20')
  pictures.set(what, c)
  return c
}

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/** Work on foot at the farm at the Twiete in Uelzen, every day anew. */
export class Farmhand {
  /** What the player carries. */
  carried: Chore | null = null
  private readonly yard: Yard
  private readonly around: Surroundings
  /** The hen house of this farm; the map in some tests has none. */
  private readonly home: Spot | undefined
  /** Where each kind of thing stands at this farm. */
  private readonly places = new Map<string, Spot[]>()
  private greeted = -1
  /** Were the hens fed already at the last look? */
  private tended = true

  constructor(map: Pick<GameMap, 'world'>, yard: Yard, around: Surroundings) {
    this.yard = yard
    this.around = around
    this.home = yard.houses.find(({ x }) => x < 0)
    const { home } = this
    if (!home) return
    for (const [kind, x, y] of map.world.things) {
      const spot = { x: x * M, y: y * M }
      if (far(spot, home) > 60 * M) continue
      this.places.set(kind, [...(this.places.get(kind) ?? []), spot])
    }
    const [barn] = map.world.buildings
      .filter((b) => b.form === 'scheune' && !b.wing)
      .map((b) => ({ x: (b.x + b.w / 2) * M, y: (b.y + b.h) * M, w: b.w }))
      .filter((b) => far(b, home) < 60 * M)
      .sort((a, b) => b.w - a.w)
    if (barn) this.places.set('barn', [barn])
  }

  private near(kind: string, man: Spot) {
    return this.places.get(kind)?.some((spot) => far(spot, man) < REACH)
  }

  private get done() {
    return this.yard.saved.work ?? []
  }

  /** What is still to do today. */
  get left() {
    const { saved } = this.yard,
      open = CHORES.map((_, n) => n)
    if (!saved.hens) open.push(HENS)
    return open.filter((n) => !this.done.includes(n))
  }

  /** What can be done from here. */
  deeds(man: Spot): { label: string; run(): void }[] {
    const { carried } = this
    if (carried)
      return this.near(carried.to.kind, man)
        ? [{ label: carried.to.label, run: () => this.deliver(carried) }]
        : []
    return CHORES.filter(
      ({ from }, n) => !this.done.includes(n) && this.near(from.kind, man),
    ).map((chore) => ({
      label: chore.from.label,
      run: () => {
        this.carried = chore
        this.around.sound('clatter', 0.5)
        this.around.say(chore.way)
      },
    }))
  }

  private deliver(chore: Chore) {
    this.carried = null
    this.around.sound(chore.sound)
    this.finish(CHORES.indexOf(chore), chore.thanks)
  }

  private finish(n: number, thanks: string) {
    const saved = this.yard.change()
    saved.work = [...(saved.work ?? []), n]
    const coins = this.around.pay(),
      { length } = this.left
    this.around.say(
      `${thanks} +${coins} Taler${length ? '' : '. Für heute ist alles getan!'}`,
    )
  }

  /** Call it for every frame. `free`: The player is on foot and has free hands. */
  update(man: Spot, free: boolean) {
    const { home } = this
    if (!home) return
    const away = far(man, home),
      { hens = false } = this.yard.saved
    if (this.carried && (!free || away > LEAVES)) {
      this.carried = null
      this.around.say('Du hast abgestellt, was du getragen hast.')
    }
    // Whoever strews grain right here has done a part of the work.
    if (hens && !this.tended && away < REACH && !this.done.includes(HENS))
      this.finish(HENS, 'Die Hühner picken schon!')
    this.tended = hens
    const { day } = this.yard.saved
    if (away < 45 * M && free && this.greeted !== day) {
      this.greeted = day
      const { left } = this
      if (left.length)
        this.around.say(`Auf dem Hof zu tun: ${this.names(left)}.`)
    }
  }

  private names(left: number[]) {
    return left.map((n) => CHORES[n]?.title ?? 'Hühner füttern').join(', ')
  }

  /** For the list of things to do. */
  tasks(): Task[] {
    const { home, left, carried } = this
    if (!home || !left.length) return []
    return [
      {
        id: `farmhand-${this.yard.saved.day}`,
        title: 'Auf dem Hof in Uelzen helfen',
        text: carried ? carried.way : `${this.names(left)}.`,
        at: { x: home.x + 60, y: home.y + 20 },
      },
    ]
  }

  /** What the player carries, in front of them. */
  items(man: Walker): Item[] {
    if (!this.carried) return []
    const c = picture(this.carried.what)
    return [
      {
        id: this,
        c,
        x: man.x - c.w / 2 + [0, -6, 6, 0][man.side],
        y: man.y - 7 - c.h,
        // Whoever turns the back hides it.
        base: man.y + (man.side === 3 ? -0.05 : 0.05),
      },
    ]
  }
}
