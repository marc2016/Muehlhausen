import type { Area, Brush } from './fireworks'
import type { Roof } from './houses'
import type { Item } from './map'
import type { Side } from './player'
import { NOSE, parcel, SEAT, shadow, TEAM, team, walker } from './sleigh'

/** Seconds until he comes for the first time and between two visits. */
const FIRST = [15, 35] as const
const PAUSE = [90, 210] as const
/** Of all his visits so many bring a present, if a roof is in view. */
const DELIVERIES = 0.6
/** Units per second in the air, on foot, down the rope and up again. */
const FLY = 75
const WALK = 24
const DOWN = 22
const UP = 17
/** How high the runners are above the ground while he only passes. */
const HEIGHT = 80
/** How high above the chimney or the roof the sleigh waits. */
const HOVER = 58
/** So far outside the view he is gone for good. */
const AWAY = TEAM.w / 2 + 20

export type Heard = 'jingle' | 'hoho' | 'beam' | 'thanks'
export type Manner = 'land' | 'rope' | 'beam'

/** Everything is above the map; a roof in the front never hides him. */
export const SKY = 2e6 + 0.5

/**
 * How he gets a present into the house below such a roof. Where he lands, the
 * chimney has to be seen above the antlers.
 */
export function mannerOf({ chimney, w, h }: Roof): Manner {
  if (!chimney) return 'beam'
  return w >= TEAM.w && h >= 54 ? 'land' : 'rope'
}

interface Spark {
  x: number
  y: number
  age: number
  gold: boolean
}

/** Father Christmas while he is out of his sleigh. */
interface Man {
  x: number
  y: number
  side: Side
  step: number
  sack: boolean
  /** From 0 for dissolved to 1. */
  solid: number
}

interface Visit {
  manner: Manner
  roof: Roof
  /** Where the sleigh waits. */
  stop: { x: number; y: number }
  /** Where he stands to let go of the present. */
  goal: { x: number; y: number }
}

type Phase =
  'pass' | 'come' | 'wait' | 'out' | 'give' | 'back' | 'ready' | 'leave'

const between = (random: () => number, [a, b]: readonly [number, number]) =>
  a + random() * (b - a)

/** On an upright phone the signs at the top cover so much of the view. */
const clear = ({ w, h }: Area) => (h > w * 1.3 ? h * 0.3 : 0)

/** On Christmas Eve he crosses the view now and then. */
export class Santa {
  private readonly random: () => number
  private readonly heard: (what: Heard, x: number, y: number) => void
  private due: number
  private phase: Phase | null = null
  private visit: Visit | null = null
  /** Seconds in this phase. */
  private age = 0
  private way: 1 | -1 = 1
  /** The middle of the team, at the height of the runners. */
  private x = 0
  private y = 0
  private from = { x: 0, y: 0 }
  /** How far below the sleigh its shadow is. */
  private high = HEIGHT
  private speed = 0
  private run = 0
  private man: Man | null = null
  private gift: { x: number; y: number; kind: number } | null = null
  private kind = 0
  private sparks: Spark[] = []
  private dust = 0
  private ring = 0
  private greeted = false
  private words = 0
  private readonly ids = {
    team: {},
    man: {},
    shadow: {},
    gift: {},
    words: {},
  }

  /** `heard` is told what sounds and where. */
  constructor(
    random: () => number = Math.random,
    heard: (what: Heard, x: number, y: number) => void = () => {},
  ) {
    this.random = random
    this.heard = heard
    this.due = between(random, FIRST)
  }

  /** What he does at the moment, or null while he is away. */
  get doing() {
    return this.phase && { phase: this.phase, manner: this.visit?.manner }
  }

  /** Where he is seen: the runners of the sleigh, and himself outside of it. */
  get place() {
    return { x: this.x, y: this.y, high: this.high, man: this.man }
  }

  /**
   * Lets `seconds` pass. He only sets out on his `day`, but always ends a
   * visit. `roofs` tells which ones are in a part of the map.
   */
  update(
    seconds: number,
    view: Area,
    day: boolean,
    roofs: (x: number, y: number, w: number, h: number) => Roof[],
  ) {
    this.fade(seconds)
    if (!this.phase) {
      if (!day) return
      this.due -= seconds
      if (this.due <= 0) this.start(view, roofs)
      return
    }
    this.age += seconds
    this.words -= seconds
    this.move(seconds, view)
    this.glitter(seconds)
    if (this.gone(view)) this.end()
  }

  /** He takes his sleigh back from this place on the ground and flies away. */
  depart(x: number, y: number, way: 1 | -1) {
    this.end()
    this.way = way
    this.run = this.ring = this.high = 0
    this.speed = FLY * 2
    this.x = x
    this.y = y
    this.from = { x, y }
    this.next('leave')
    this.greet()
  }

  private end() {
    this.phase = null
    this.visit = this.man = this.gift = null
    this.words = 0
    this.due = between(this.random, PAUSE)
  }

  private gone(view: Area) {
    const { x, y, phase } = this,
      left = view.x - AWAY,
      right = view.x + view.w + AWAY
    // The player went somewhere else.
    if (
      x < left - view.w ||
      x > right + view.w ||
      y < view.y - view.h ||
      y > view.y + view.h * 2 + TEAM.h
    )
      return true
    if (phase !== 'pass' && phase !== 'leave') return false
    return (
      (this.way > 0 ? x > right : x < left) || y < view.y - 20 || this.age > 60
    )
  }

  private start(view: Area, roofs: Parameters<Santa['update']>[3]) {
    const { random } = this
    this.way = random() < 0.5 ? 1 : -1
    this.age = this.run = this.ring = 0
    this.greeted = false
    this.speed = Math.max(FLY, view.w / 12)
    this.visit = random() < DELIVERIES ? this.choose(view, roofs) : null
    this.phase = this.visit ? 'come' : 'pass'
    this.high = HEIGHT
    this.x = this.way > 0 ? view.x - AWAY + 1 : view.x + view.w + AWAY - 1
    this.y = this.visit
      ? this.visit.stop.y - 30 - random() * 30
      : view.y +
        Math.max(clear(view), view.h * 0.1) +
        50 +
        view.h * random() * 0.2
    this.from = { x: this.x, y: this.y }
  }

  /** Takes a roof in view. Each manner is as likely as the others. */
  private choose(
    view: Area,
    roofs: Parameters<Santa['update']>[3],
  ): Visit | null {
    // Nothing of it may be hidden by the edge of the screen.
    const side = Math.min(70, view.w * 0.22),
      left = view.x + side,
      right = view.x + view.w - side,
      top = view.y + clear(view) + TEAM.h + 5,
      bottom = view.y + view.h - 50,
      // Rudolf and the sleigh on a roof
      half = TEAM.w / 2,
      by = new Map<Manner, Visit[]>()
    for (const roof of roofs(left, view.y, right - left, view.h)) {
      const visit = this.plan(roof),
        { goal, stop } = visit
      if (
        goal.x < left ||
        goal.x > right ||
        (visit.manner === 'land' &&
          (stop.x - half < view.x || stop.x + half > view.x + view.w)) ||
        stop.y < top ||
        goal.y < view.y + clear(view) + 40 ||
        Math.max(goal.y, stop.y) > bottom
      )
        continue
      by.set(visit.manner, [...(by.get(visit.manner) ?? []), visit])
    }
    const pick = <T>(list: T[]) => list[Math.floor(this.random() * list.length)]
    return by.size ? pick(pick([...by.values()])) : null
  }

  private plan(roof: Roof): Visit {
    const manner = mannerOf(roof),
      { chimney } = roof
    if (manner === 'land')
      return {
        manner,
        roof,
        stop: { x: roof.x, y: roof.low - 2 },
        // In front of the chimney, on its left
        goal: { x: chimney!.x - 14, y: chimney!.y + 19 },
      }
    const goal = chimney ?? { x: roof.x, y: roof.y + 4 }
    return {
      manner,
      roof,
      stop: { x: goal.x + SEAT * this.way, y: goal.y - HOVER },
      goal,
    }
  }

  private next(phase: Phase) {
    this.phase = phase
    this.age = 0
  }

  /** Where he sits in the sleigh. */
  private get seat() {
    return { x: this.x - SEAT * this.way, y: this.y - 3 }
  }

  private move(seconds: number, view: Area) {
    const { visit, way } = this
    this.jingle(seconds)
    if (this.phase === 'pass') {
      this.run += seconds * 9
      this.x += way * this.speed * seconds
      this.y = this.from.y - this.age * 1.5 + Math.sin(this.age * 1.7) * 4
      if (!this.greeted && (this.x - view.x - view.w / 2) * way > 0)
        this.greet()
      return
    }
    if (this.phase === 'leave')
      return this.rise(seconds, visit?.manner !== 'land' && !!visit)
    if (!visit) return
    const { stop, goal, manner } = visit,
      land = manner === 'land'
    switch (this.phase) {
      case 'come': {
        // Fast at first and ever slower, until he stands still.
        const far = Math.abs(stop.x - this.from.x),
          long = Math.max(3, (far * 1.7) / this.speed),
          t = Math.min(1, this.age / long),
          near = 1 - (1 - t) ** 2,
          sink = t * t * (3 - 2 * t)
        this.run += seconds * (land && t > 0.9 ? 4 : 9)
        this.x = this.from.x + (stop.x - this.from.x) * near
        this.y = this.from.y + (stop.y - this.from.y) * sink
        this.high = HEIGHT + ((land ? 0 : HOVER) - HEIGHT) * sink
        if (t === 1) this.next('wait')
        return
      }
      case 'wait':
        this.float(seconds)
        if (this.age < 0.7) return
        this.man = { ...this.seat, side: 0, step: 0, sack: true, solid: 1 }
        this.kind = Math.floor(this.random() * 3)
        if (manner === 'beam') {
          this.man = { ...goal, side: 0, step: 0, sack: true, solid: 0 }
          this.heard('beam', goal.x, goal.y)
        }
        return this.next('out')
      case 'out':
        this.float(seconds)
        if (!this.go(seconds, goal, DOWN)) return
        if (land) this.man!.side = 2
        return this.next('give')
      case 'give':
        this.float(seconds)
        if (!this.give(goal)) return
        this.man!.sack = false
        return this.next('back')
      case 'back':
        this.float(seconds)
        if (!this.go(seconds, manner === 'beam' ? goal : this.seat, UP, true))
          return
        this.man = null
        this.greet()
        return this.next('ready')
      case 'ready':
        this.float(seconds)
        if (this.age < 1) return
        this.from = { x: this.x, y: this.y }
        return this.next('leave')
    }
  }

  /** Flies away, from the ground or from above a roof. */
  private rise(seconds: number, hovers: boolean) {
    const t = this.age
    this.run += seconds * Math.min(9, 4 + t * 4)
    this.x += this.way * Math.min(this.speed * 1.5, t * 45) * seconds
    this.y = this.from.y - Math.min(t * 14, t * t * 7)
    this.high = (hovers ? HOVER : 0) + this.from.y - this.y
  }

  /** In the air the sleigh goes gently up and down while it waits. */
  private float(seconds: number) {
    if (!this.visit || this.visit.manner === 'land') return
    this.run += seconds * 3
    const { y } = this.visit.stop
    this.y = y + Math.sin(this.run / 1.7) * 1.5
  }

  /** Brings him to a place and says whether he is there. */
  private go(
    seconds: number,
    to: { x: number; y: number },
    speed: number,
    back = false,
  ) {
    const man = this.man!,
      { manner } = this.visit!
    if (manner === 'beam') {
      const t = Math.min(1, this.age / 1.5)
      man.solid = back ? 1 - t : t
      return t === 1
    }
    const dx = to.x - man.x,
      dy = to.y - man.y,
      far = Math.hypot(dx, dy),
      way = (manner === 'land' ? WALK : speed) * seconds
    if (manner === 'land') {
      man.step += seconds * 7
      man.side = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
    }
    if (far > way) {
      man.x += (dx / far) * way
      man.y += (dy / far) * way
      return false
    }
    man.x = to.x
    man.y = to.y
    man.step = 0
    return true
  }

  /** Lets go of the present, or takes it through the roof with him. */
  private give(goal: { x: number; y: number }) {
    const { roof, manner } = this.visit!,
      man = this.man!,
      { chimney } = roof,
      t = this.age
    if (manner === 'beam') {
      if (t < 2) {
        man.solid = Math.min(1, 1 - (t - 0.5) / 1.5)
        return false
      }
      // For a moment nobody is to be seen: he is inside.
      man.solid = 0
      if (t < 3.6) return false
      if (man.sack) {
        man.sack = false
        this.heard('thanks', goal.x, goal.y)
        this.heard('beam', goal.x, goal.y)
      }
      man.solid = Math.min(1, (t - 3.6) / 1.4)
      if (t < 5.4) return false
      this.heard('beam', goal.x, goal.y)
      return true
    }
    const long = manner === 'land' ? 0.9 : 0.6
    if (t < 0.4) return false
    const s = Math.min(1, (t - 0.4) / long),
      start = { x: man.x + (manner === 'land' ? 6 : 0), y: man.y - 12 },
      down = chimney!.y + 5
    this.gift = {
      kind: this.kind,
      x: start.x + (chimney!.x - start.x) * s,
      y:
        start.y +
        (down - start.y) * s * s -
        (manner === 'land' ? Math.sin(s * Math.PI) * 14 : 0),
    }
    if (s < 1) return false
    this.heard('thanks', goal.x, goal.y)
    this.gift = null
    // A little puff out of the chimney
    for (let i = 0; i < 14; i++)
      this.spark(
        chimney!.x + (this.random() - 0.5) * 12,
        chimney!.y - this.random() * 10,
      )
    return true
  }

  private greet() {
    this.greeted = true
    this.words = 2.6
    this.heard('hoho', this.x, this.y)
  }

  /** The bells ring while the reindeer run. */
  private jingle(seconds: number) {
    if (
      this.phase !== 'pass' &&
      this.phase !== 'come' &&
      this.phase !== 'leave'
    )
      return
    this.ring -= seconds
    if (this.ring > 0) return
    this.ring = 0.52
    this.heard('jingle', this.x, this.y)
  }

  private spark(x: number, y: number) {
    this.sparks.push({ x, y, age: 0, gold: this.random() < 0.6 })
  }

  /** Behind the runners the air glitters. */
  private glitter(seconds: number) {
    const { phase, random } = this,
      { man } = this
    this.dust += seconds
    for (; this.dust > 0.03; this.dust -= 0.03) {
      if (phase === 'pass' || phase === 'come' || phase === 'leave')
        this.spark(
          this.x - this.way * (TEAM.w / 2 - random() * 34),
          this.y - random() * 12,
        )
      if (this.beaming && man)
        this.spark(man.x + (random() - 0.5) * 20, man.y - random() * 34)
    }
  }
  private fade(seconds: number) {
    for (const s of this.sparks) {
      s.age += seconds
      s.y += seconds * 9
    }
    this.sparks = this.sparks.filter((s) => s.age < 1.4)
  }

  private get beaming() {
    return (
      this.visit?.manner === 'beam' &&
      !!this.man &&
      (this.phase === 'out' || this.phase === 'give' || this.phase === 'back')
    )
  }

  /** The pictures to show, and how solid each is. */
  view(say: (words: string) => Item['c']): (Item & { alpha: number })[] {
    if (!this.phase) return []
    const { x, y, way, man, gift, ids, phase } = this,
      list: (Item & { alpha: number })[] = [],
      still =
        this.visit?.manner === 'land' && phase !== 'come' && phase !== 'leave',
      f = still ? 4 : Math.floor(this.run) % 4,
      add = (
        id: object,
        c: Item['c'],
        px: number,
        foot: number,
        base = SKY,
        alpha = 1,
      ) => list.push({ id, c, x: px - c.w / 2, y: foot - c.h, base, alpha })
    // The night darkens the shadow like the ground.
    if (!still) add(ids.shadow, shadow(), x, y + this.high + 6, 1.9e6)
    add(ids.team, team(way, f, !man), x, y + TEAM.h - TEAM.foot)
    if (man && man.solid > 0) {
      const c = walker(man.side, Math.floor(man.step) % 4, man.sack),
        // Up on the roof he is behind the sleigh.
        base =
          this.visit?.manner === 'land' && man.y < y ? SKY - 0.1 : SKY + 0.1
      add(ids.man, c, man.x, man.y + 3, base, man.solid)
    }
    if (gift) add(ids.gift, parcel(gift.kind), gift.x, gift.y, SKY + 0.2)
    if (this.words > 0)
      add(ids.words, say('Ho ho ho!'), this.seat.x, y - 42, 1e7)
    return list
  }

  /** Glitter, Rudolf's nose, the rope and the beam. */
  draw(brush: Brush) {
    const { man, x, y, way } = this
    if (this.phase) {
      const nx = x + way * NOSE.ahead,
        ny = y - NOSE.up
      for (const [dx, dy] of [
        [0, 0],
        [-2.5, 0],
        [2.5, 0],
        [0, -2.5],
        [0, 2.5],
      ])
        brush(nx + dx, ny + dy, 5, 0xff3b30, 0.14)
    }
    if (man && this.visit?.manner === 'rope') {
      const { x: sx } = this.seat
      for (let py = y - 1; py < man.y - 34; py += 1.5)
        brush(sx, py, 1.5, 0xc98f58, 1)
    }
    if (this.beaming && man) {
      const flicker = 0.75 + Math.sin(this.age * 23) * 0.25
      for (let py = y + 2; py < man.y; py += 5)
        for (let px = -10; px <= 10; px += 5)
          brush(
            man.x + px,
            py,
            5,
            Math.abs(px) > 5 ? 0x2fa8f5 : 0x9fe4ff,
            (Math.abs(px) > 5 ? 0.42 : 0.36) * flicker,
          )
    }
    for (const s of this.sparks) {
      const left = 1 - s.age / 1.4
      if (Math.floor(s.age * 12 + s.x) % 4 === 0) continue
      brush(s.x, s.y, left > 0.5 ? 1.5 : 1, s.gold ? 0xffc83c : 0xffffff, left)
    }
  }
}
