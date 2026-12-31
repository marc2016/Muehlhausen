import type { Goal, World } from '../map/map'
import { type Obstacles, type Side, SPEED } from '../map/player'

/** Units in a metre, as on the map. */
const M = 8

/** What games tell each other about a ball: where it was and how it moved then. */
export interface Kick {
  /** Those of the pitches are -1, -2 and so on; a player's own has their account's number. */
  ball: number
  x: number
  y: number
  /** Units per second. */
  u: number
  v: number
  /** Its owner has picked it up. */
  gone?: true
}

/** The same as the server passes it on. */
export interface BallNews {
  balls: (Kick & {
    /** Milliseconds since then. */
    age: number
    /** The player who kicked it. */
    by: number
  })[]
  /** These are all that were moved; the others are where they belong. */
  all?: true
}

export interface Ball {
  readonly id: number
  x: number
  y: number
  u: number
  v: number
  /** How far it has rolled, for its picture. */
  rolled: number
  /** Seconds since a shot, or null if it only rolls. */
  air: number | null
  /** Up to when it has moved, and when somebody touched it last, in milliseconds. */
  time: number
  touched: number
  /** Who kicked it last: a player, `ME`, or nobody yet. */
  by: number | null
  /** The goal it is in, and since when. */
  goal?: { goal: Goal; since: number } | undefined
  /** How far beside its place it is shown, so that a correction does not make it leap. */
  aside: { x: number; y: number }
}

/** The one who plays here; the server gives numbers from 1 on. */
export const ME = 0

interface Kicker {
  x: number
  y: number
  side: Side
}

/** A vehicle that pushes balls. */
interface Pusher {
  x: number
  y: number
  angle: number
  speed: number
  size: { length: number; width: number }
}

export interface Field {
  ground: Obstacles
  /** What nobody can move, unlike vehicles. */
  walls: Obstacles
  /** Tells the other games. */
  tell(kick: Kick): void
  kicked(ball: Ball, hard: boolean): void
  bounced(ball: Ball, speed: number): void
  scored(ball: Ball): void
}

const RADIUS = 3
/** So close to the feet a ball is dribbled, and so close it can be shot. */
const TOUCH = 9
export const REACH = 18
/** So far ahead of the feet a dribbled ball is meant to go. */
const LEAD = 24
/** Each second a rolling ball loses this much speed, and this part of it. */
const DRAG = 60
const PART = 0.55
/** What is left of the speed after a bounce. */
const BOUNCE = 0.55
/** Units per second. From `FLYING` on a ball leaves the ground. */
const SHOT = 260
const HARD = 360
const FLYING = 200
/** Nobody walks faster than this; whoever does was put somewhere else. */
const FASTEST = 600
/** Seconds between two touches while dribbling, and between two messages about bounces. */
const PAUSE = 0.2
/** Longer than any ball rolls, in seconds. */
const LONGEST = 10
/** A ball that nobody touches goes back after so many milliseconds. */
export const LIFE = 15 * 60_000
/** So long it lies in the goal. */
const CHEER = 3000
/** The penalty spot, in metres from the line. */
const SPOT = 11

const AHEAD = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
] as const

/** How high a ball is, in units: a shot flies, and hops twice. */
export function heightOf({ air }: Pick<Ball, 'air'>): number {
  if (air === null) return 0
  let t = air
  for (const [long, high] of [
    [0.55, 9],
    [0.35, 4],
    [0.2, 1.5],
  ]) {
    if (t < long) return (4 * high * t * (long - t)) / (long * long)
    t -= long
  }
  return 0
}

/** Is this place between the posts and behind the line? */
export function inGoal([gx, gy, u, v]: Goal, x: number, y: number): boolean {
  const dx = x / M - gx,
    dy = y / M - gy,
    deep = dx * u + dy * v
  return deep > 0.2 && deep < 2.2 && Math.abs(dy * u - dx * v) < 3.6
}

/** The balls in the village: how they roll, and who kicks them. */
export class Football {
  private readonly balls = new Map<number, Ball>()
  private readonly homes = new Map<number, { x: number; y: number }>()
  private readonly goals: Goal[]
  private readonly field: Field
  /** Where the player was, to tell how they move. */
  private before?: { x: number; y: number }
  private way = { u: 0, v: 0 }
  private nextTouch = 0
  private nextTold = 0

  constructor(
    world: Pick<World, 'pitches' | 'goals'>,
    field: Field,
    now: number,
  ) {
    this.field = field
    this.goals = world.goals
    let id = 0
    for (const [sport, x, y] of world.pitches ?? [])
      if (sport === 'soccer') {
        const home = { x: x * M, y: y * M }
        this.homes.set(--id, home)
        this.place(id, home, now)
      }
  }

  all(): Iterable<Ball> {
    return this.balls.values()
  }

  /** The ball that the player can shoot from here. */
  near({ x, y }: { x: number; y: number }): Ball | undefined {
    let best: Ball | undefined,
      least = REACH
    for (const ball of this.balls.values()) {
      const far = Math.hypot(ball.x - x, ball.y - y)
      if (far < least && !ball.goal) {
        best = ball
        least = far
      }
    }
    return best
  }

  /** Shoots the ball next to the player. */
  shoot(man: Kicker, now: number) {
    const ball = this.near(man)
    if (!ball) return
    const { u, v } = this.way,
      speed = Math.hypot(u, v),
      [a, b] = speed > 10 ? [u / speed, v / speed] : AHEAD[man.side],
      strong = speed > SPEED * 1.2 ? HARD : SHOT
    this.kick(ball, a * strong, b * strong, now)
    this.nextTouch = now + 400
    this.field.kicked(ball, true)
  }

  /** Puts the player's own ball down in front of them. False if there is no room. */
  putDown(id: number, man: Kicker, now: number): boolean {
    const [a, b] = AHEAD[man.side],
      spot = [12, 6, 0]
        .map((far) => ({ x: man.x + a * far, y: man.y + b * far }))
        .find(({ x, y }) => !this.solid(this.field.ground, x, y))
    if (!spot) return false
    this.kick(this.place(id, spot, now), 0, 0, now)
    return true
  }

  pickUp(id: number) {
    const ball = this.balls.get(id)
    if (!ball || !this.balls.delete(id)) return
    this.field.tell({ ball: id, x: ball.x, y: ball.y, u: 0, v: 0, gone: true })
  }

  /** Hears from the server what others, or this player, did. `self` is the player's number. */
  hear({ balls, all }: BallNews, self: number | null, now: number) {
    if (all) {
      const known = new Set(balls.map(({ ball }) => ball))
      for (const { id } of [...this.balls.values()])
        if (!known.has(id)) this.goHome(id, now)
    }
    for (const { ball: id, x, y, u, v, age, by, gone } of balls) {
      const known = this.balls.get(id),
        old = known && { ...known },
        mine = by === self
      if (gone) {
        this.balls.delete(id)
        continue
      }
      // The echo of what this game knows already.
      if (mine && old?.by === ME && !all) continue
      const ball = this.place(id, { x, y }, now - age),
        speed = Math.hypot(u, v)
      ball.u = u
      ball.v = v
      ball.by = mine ? ME : by
      ball.air = speed > FLYING ? 0 : null
      // One that lies in the goal stays there, and is not cheered at twice.
      if (old?.goal && inGoal(old.goal.goal, x, y)) ball.goal = old.goal
      this.roll(ball, now)
      this.look(ball, now - age, now)
      if (!old) continue
      ball.rolled = old.rolled
      const dx = old.x + old.aside.x - ball.x,
        dy = old.y + old.aside.y - ball.y
      if (Math.hypot(dx, dy) < 80) ball.aside = { x: dx, y: dy }
      if (speed > Math.hypot(old.u, old.v) + 20)
        this.field.kicked(ball, speed > FLYING)
    }
  }

  /** Lets the balls roll, and the player on foot or their vehicle touch them. */
  update(seconds: number, now: number, man: Kicker | null, car: Pusher | null) {
    this.follow(seconds, man)
    for (const ball of [...this.balls.values()]) {
      if (now - ball.touched > LIFE) {
        if (!this.isHome(ball)) this.goHome(ball.id, now)
        else ball.touched = now
        continue
      }
      this.roll(ball, now)
      const fade = Math.exp(-10 * seconds)
      ball.aside.x *= fade
      ball.aside.y *= fade
      if (ball.goal) {
        if (now > ball.goal.since + CHEER) this.leaveGoal(ball, now)
        continue
      }
      if (now < this.nextTouch) continue
      if (man) this.dribble(ball, man, now)
      if (car) this.push(ball, car, now)
    }
  }

  /** How the player moves, in units per second. */
  private follow(seconds: number, man: Kicker | null) {
    const { before } = this
    this.way = { u: 0, v: 0 }
    this.before = man ? { x: man.x, y: man.y } : undefined
    if (!man || !before || !seconds) return
    const u = (man.x - before.x) / seconds,
      v = (man.y - before.y) / seconds
    if (Math.hypot(u, v) < FASTEST) this.way = { u, v }
  }

  private dribble(ball: Ball, man: Kicker, now: number) {
    const { u, v } = this.way,
      speed = Math.hypot(u, v),
      dx = ball.x - man.x,
      dy = ball.y - man.y,
      far = Math.hypot(dx, dy)
    // Only a ball in front of the feet, and none that flies past.
    if (speed < 10 || far > TOUCH || dx * u + dy * v < 0) return
    if (heightOf(ball) > 5) return
    // Back to the line ahead of the feet, or the ball would drift off to one side.
    const a = (u / speed) * LEAD - dx,
      b = (v / speed) * LEAD - dy,
      long = Math.hypot(a, b) || 1,
      fast = speed * 1.2 + 12
    this.kick(ball, (a / long) * fast, (b / long) * fast, now)
    this.nextTouch = now + PAUSE * 1000
    this.field.kicked(ball, false)
  }

  private push(ball: Ball, car: Pusher, now: number) {
    if (Math.abs(car.speed) < 10) return
    const cos = Math.cos(car.angle),
      sin = Math.sin(car.angle),
      dx = ball.x - car.x,
      dy = ball.y - car.y
    if (
      Math.abs(dx * cos + dy * sin) > car.size.length / 2 + RADIUS ||
      Math.abs(dy * cos - dx * sin) > car.size.width / 2 + RADIUS
    )
      return
    const way = Math.sign(car.speed),
      fast = Math.min(HARD, Math.abs(car.speed) * 1.3 + 30) * way,
      // A little to the side on which it is.
      out = Math.sign(dy * cos - dx * sin) * 25
    this.kick(ball, cos * fast - sin * out, sin * fast + cos * out, now)
    this.nextTouch = now + PAUSE * 1000
    this.field.kicked(ball, true)
  }

  private kick(ball: Ball, u: number, v: number, now: number) {
    ball.u = u
    ball.v = v
    ball.air = Math.hypot(u, v) > FLYING ? 0 : null
    ball.time = ball.touched = now
    ball.by = ME
    this.tell(ball)
  }

  private tell({ id, x, y, u, v }: Ball) {
    const tenth = (value: number) => Math.round(value * 10) / 10
    this.field.tell({
      ball: id,
      x: tenth(x),
      y: tenth(y),
      u: tenth(u),
      v: tenth(v),
    })
  }

  /** Moves a ball on until `now`, in small steps. */
  private roll(ball: Ball, now: number) {
    let left = Math.min(LONGEST, (now - ball.time) / 1000)
    ball.time = Math.max(ball.time, now)
    for (; left > 0 && (ball.u || ball.v); left -= 1 / 60)
      this.step(ball, Math.min(left, 1 / 60), now)
  }

  private step(ball: Ball, seconds: number, now: number) {
    const { ground, walls } = this.field,
      speed = Math.hypot(ball.u, ball.v),
      slower = Math.max(0, speed - (DRAG + PART * speed) * seconds),
      // Under a car that was just parked there it can still roll out.
      around = this.solid(ground, ball.x, ball.y) ? walls : ground
    ball.u *= slower / speed
    ball.v *= slower / speed
    if (ball.air !== null) ball.air += seconds
    const x = ball.x + ball.u * seconds,
      y = ball.y + ball.v * seconds
    let hit = false
    if (this.solid(around, x, ball.y)) {
      ball.u *= -BOUNCE
      hit = true
    } else ball.x = x
    if (this.solid(around, ball.x, y)) {
      ball.v *= -BOUNCE
      hit = true
    } else ball.y = y
    ball.rolled += slower * seconds
    if (hit) this.field.bounced(ball, speed)
    this.look(ball, now, now)
    // The net takes the speed out of it.
    if (ball.goal && hit) ball.u = ball.v = 0
    if (Math.hypot(ball.u, ball.v) < 4) ball.u = ball.v = 0
    if (ball.by !== ME) return
    // The game of whoever kicked last says how it went on.
    const still = !ball.u && !ball.v
    if (!still && !(hit && now > this.nextTold)) return
    this.nextTold = now + PAUSE * 1000
    this.tell(ball)
  }

  /** Is it a goal? */
  private look(ball: Ball, since: number, now: number) {
    if (ball.goal) return
    const goal = this.goals.find((one) => inGoal(one, ball.x, ball.y))
    if (!goal) return
    ball.goal = { goal, since }
    if (now - since < CHEER) this.field.scored(ball)
  }

  private solid(ground: Obstacles, x: number, y: number) {
    return (
      ground.blocked(x - RADIUS, y) ||
      ground.blocked(x + RADIUS, y) ||
      ground.blocked(x, y - RADIUS) ||
      ground.blocked(x, y + RADIUS)
    )
  }

  private leaveGoal(ball: Ball, now: number) {
    const [x, y, u, v] = ball.goal!.goal,
      { by } = ball,
      again = this.place(
        ball.id,
        { x: (x - u * SPOT) * M, y: (y - v * SPOT) * M },
        now,
      )
    // The others do the same by themselves; this is for whoever comes later.
    again.by = by
    if (by === ME) this.tell(again)
  }

  private isHome({ id, x, y }: Ball) {
    const home = this.homes.get(id)
    return home?.x === x && home.y === y
  }

  /** Back to its pitch, or into the bag of its owner. */
  private goHome(id: number, now: number) {
    const home = this.homes.get(id)
    if (home) this.place(id, home, now)
    else this.balls.delete(id)
  }

  private place(id: number, at: { x: number; y: number }, now: number): Ball {
    // The same ball stays the same object, so that it keeps its picture.
    const ball: Ball = Object.assign(this.balls.get(id) ?? {}, {
      id,
      x: at.x,
      y: at.y,
      u: 0,
      v: 0,
      rolled: 0,
      air: null,
      time: now,
      touched: now,
      by: null,
      goal: undefined,
      aside: { x: 0, y: 0 },
    })
    this.balls.set(id, ball)
    return ball
  }
}
