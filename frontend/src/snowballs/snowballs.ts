import { AHEAD, type Standing } from '../gear/gear'
import { SPEED } from '../map/player'

/** What games tell each other about a snowball: where it left the hand, and its speed. */
export interface Toss {
  x: number
  y: number
  /** Units per second. */
  u: number
  v: number
}

/** Somebody on foot; the same object as long as they are in the village. */
export interface Body {
  x: number
  y: number
}

/** Somebody who can be hit. */
export interface Target {
  body: Body
  /** Whoever plays here, another player, or one of the villagers, who are not the same in each game. */
  kind: 'me' | 'player' | 'villager'
  /** Throws one back. */
  answers?: boolean
}

export interface Snowball extends Toss {
  /** Who has thrown it, if they are in sight. */
  readonly by: Body | null
  readonly kind: Target['kind']
  /** Seconds since it left the hand. */
  age: number
}

/** Snow that sticks to somebody or to a wall. */
export interface Splat {
  /** Where it is, or how far from the feet of `on`. */
  x: number
  y: number
  up: number
  on: Body | null
  /** Seconds that are left. */
  left: number
}

/** Snow that flies apart. */
export interface Puff {
  x: number
  y: number
  up: number
  age: number
}

export interface Around {
  /** Does something stand here that is higher than a snowball flies? */
  wall(x: number, y: number): boolean
  /** Everybody who can be hit now. */
  targets(): Target[]
  /** Tells the other games. */
  tell(toss: Toss): void
  thrown(ball: Snowball): void
  burst(ball: Snowball, hit: Target | null): void
}

/** Seconds that each one flies. */
export const FLIGHT = 0.62
/** Units per second, standing or walking, and from a sprint. */
const FAST = 160
const FASTER = 230
/** How high it leaves the hand, and how much it rises on the way. */
const HAND = 17
const RISE = 9
/** Whoever is so near to its shadow is hit, across and along the picture. */
const WIDE = 7
const DEEP = 6
/** So far to the side, as an angle, it still turns towards somebody. */
const AIM = 0.5
/** Seconds that snow sticks to people and to walls, and that a puff lasts. */
const STICKS = 4
const STAINS = 9
export const PUFF = 0.45
const MOST = 14
/** Seconds until a passer-by has formed one, and how near the player must be then. */
const ANSWER = 1.3
const REACH = 110
/** Whoever is faster was put somewhere else. */
const LEAP = 600

export function heightOf({ age }: Pick<Snowball, 'age'>): number {
  const part = Math.min(1, age / FLIGHT)
  return HAND * (1 - part) + 4 * RISE * part * (1 - part)
}

const tenth = (value: number) => Math.round(value * 10) / 10

/** The snowballs in the air and what is left of them. */
export class Snowballs {
  readonly balls: Snowball[] = []
  splats: Splat[] = []
  puffs: Puff[] = []
  private answers: { body: Body; left: number }[] = []
  private readonly around: Around
  private readonly random: () => number
  private before?: { x: number; y: number }
  private way = { u: 0, v: 0 }

  constructor(around: Around, random: () => number = Math.random) {
    this.around = around
    this.random = random
  }

  /** The player throws. */
  toss(man: Standing & Body) {
    const { u, v } = this.way,
      pace = Math.hypot(u, v),
      [a, b] = pace > 10 ? [u / pace, v / pace] : AHEAD[man.side],
      fast = pace > SPEED * 1.2 ? FASTER : FAST,
      [c, d] = this.aim(man, a, b, fast * FLIGHT),
      toss = {
        x: tenth(man.x),
        y: tenth(man.y),
        u: tenth(c * fast),
        v: tenth(d * fast),
      }
    this.fly(toss, man, 'me')
    this.around.tell(toss)
  }

  /** Another player has thrown. */
  hear({ x, y, u, v }: Toss, by: Body | null) {
    this.fly({ x, y, u, v }, by, 'player')
  }

  /** `man` is the player while they are on foot. */
  update(seconds: number, man: Body | null) {
    this.follow(seconds, man)
    const targets =
      this.balls.length || this.splats.length || this.answers.length
        ? this.around.targets()
        : []
    this.answer(seconds, targets)
    for (const ball of [...this.balls])
      if (this.move(ball, seconds, targets))
        this.balls.splice(this.balls.indexOf(ball), 1)
    for (const puff of this.puffs) puff.age += seconds
    this.puffs = this.puffs.filter(({ age }) => age < PUFF)
    for (const splat of this.splats) splat.left -= seconds
    // Whoever got into a car or went away takes the snow along.
    this.splats = this.splats.filter(
      ({ left, on }) =>
        left > 0 && (!on || targets.some(({ body }) => body === on)),
    )
  }

  /** How the player moves, in units per second. */
  private follow(seconds: number, man: Body | null) {
    const { before } = this
    this.way = { u: 0, v: 0 }
    this.before = man ? { x: man.x, y: man.y } : undefined
    if (!man || !before || !seconds) return
    const u = (man.x - before.x) / seconds,
      v = (man.y - before.y) / seconds
    if (Math.hypot(u, v) < LEAP) this.way = { u, v }
  }

  /** The direction (a, b), or that of somebody who is about there. */
  private aim(man: Body, a: number, b: number, far: number) {
    let best = [a, b],
      least = Infinity
    for (const { body, kind } of this.around.targets()) {
      if (kind === 'me') continue
      const dx = body.x - man.x,
        dy = body.y - man.y,
        long = Math.hypot(dx, dy)
      if (long < 1 || long > far + WIDE) continue
      const off = Math.acos(Math.min(1, (dx * a + dy * b) / long))
      // Rather somebody near than somebody a little straighter ahead.
      if (off > AIM || off + long / far > least) continue
      least = off + long / far
      best = [dx / long, dy / long]
    }
    return best
  }

  private fly(toss: Toss, by: Body | null, kind: Target['kind']) {
    const ball = { ...toss, by, kind, age: 0 }
    this.balls.push(ball)
    this.around.thrown(ball)
  }

  /** Moves a snowball in small steps. Returns whether it has burst. */
  private move(ball: Snowball, seconds: number, targets: Target[]): boolean {
    for (let left = seconds; left > 0; left -= 1 / 60) {
      const step = Math.min(left, 1 / 60)
      ball.age += step
      ball.x += ball.u * step
      ball.y += ball.v * step
      const hit = targets.find(
        ({ body, kind }) =>
          body !== ball.by &&
          // Villagers are others in each game, and do not throw at each other.
          (ball.kind === 'me' || kind !== 'villager') &&
          (ball.kind !== 'villager' || kind === 'me') &&
          Math.abs(body.x - ball.x) < WIDE &&
          Math.abs(body.y - ball.y) < DEEP,
      )
      if (hit) this.strike(ball, hit)
      else if (this.around.wall(ball.x, ball.y)) {
        this.stick(ball.x, ball.y, heightOf(ball), null, STAINS)
        this.burst(ball, null)
      } else if (ball.age >= FLIGHT) this.burst(ball, null)
      else continue
      return true
    }
    return false
  }

  private strike(ball: Snowball, hit: Target) {
    const { body } = hit,
      up = Math.max(8, Math.min(22, heightOf(ball)))
    this.stick(Math.max(-4, Math.min(4, ball.x - body.x)), 0, up, body, STICKS)
    this.burst(ball, hit)
    if (
      hit.answers &&
      ball.kind === 'me' &&
      !this.answers.some((one) => one.body === body)
    )
      this.answers.push({ body, left: ANSWER })
  }

  private stick(
    x: number,
    y: number,
    up: number,
    on: Body | null,
    left: number,
  ) {
    this.splats.push({ x, y, up, on, left })
    if (this.splats.length > MOST) this.splats.shift()
  }

  private burst(ball: Snowball, hit: Target | null) {
    this.puffs.push({ x: ball.x, y: ball.y, up: heightOf(ball), age: 0 })
    this.around.burst(ball, hit)
  }

  /** Those who were hit throw back to where the player is by then. */
  private answer(seconds: number, targets: Target[]) {
    const me = targets.find(({ kind }) => kind === 'me')?.body
    this.answers = this.answers.filter((one) => {
      one.left -= seconds
      if (one.left > 0) return true
      const { body } = one
      if (!me || !targets.some((other) => other.body === body)) return false
      const dx = me.x - body.x + (this.random() - 0.5) * 8,
        dy = me.y - body.y + (this.random() - 0.5) * 8,
        far = Math.hypot(dx, dy)
      if (far > REACH) return false
      const scale = Math.max(FAST, far / FLIGHT) / (far || 1)
      this.fly(
        { x: body.x, y: body.y, u: dx * scale, v: dy * scale },
        body,
        'villager',
      )
      return false
    })
  }
}
