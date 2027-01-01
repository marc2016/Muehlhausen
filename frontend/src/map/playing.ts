import { type Canvas, type Ctx, disc, hash, line, R } from './art'
import type { Seat } from './bench'
import type { Item, World } from './map'
import { edged } from './works'

// What moves on a playground. Whoever stands exactly on the seat of a swing swings, as somebody
// sits who stands on that of a bench. So neither the server nor a saved game knows of it.

export type Ride =
  'swing' | 'nest' | 'seesaw' | 'carousel' | 'rocker' | 'slide' | 'tower'

export interface PlaySeat extends Seat {
  ride: Ride
  /** What it belongs to, and where that stands, in units */
  piece: Piece
  /** Which of the seats it is */
  n: number
}
interface Piece {
  ride: Ride
  x: number
  y: number
}
/** Where a figure is seen: beside and above its place, and how far in front. */
export interface Lift {
  x: number
  y: number
  base: number
}

/** The seats, beside and above the foot of the piece. */
const SEATS: Record<string, [Ride, [x: number, y: number][]]> = {
  play_swings: [
    'swing',
    [
      [-15, 1],
      [15, 1],
    ],
  ],
  play_nest: ['nest', [[0, 1]]],
  play_seesaw: [
    'seesaw',
    [
      [-18, 1],
      [18, 1],
    ],
  ],
  play_carousel: [
    'carousel',
    [
      [8, 1],
      [-8, 1],
      [-8, -6],
      [8, -6],
    ],
  ],
  play_rocker: ['rocker', [[0, 1]]],
  play_slide: ['slide', [[15, 1]]],
  play_tower: ['tower', [[0, 1]]],
}

export function playSeats(world: World, metre: number): PlaySeat[] {
  return world.things.flatMap(([kind, x, y]) => {
    const seats = SEATS[kind]
    if (!seats) return []
    const [ride, at] = seats,
      piece = { ride, x: Math.round(x * metre), y: Math.ceil(y * metre) }
    return at.map(([dx, dy], n) => ({
      x: piece.x + dx,
      y: piece.y + dy,
      ride,
      piece,
      n,
    }))
  })
}

/** The playgrounds, each with its seats: what stands close together is one. */
export function groundsOf(seats: readonly PlaySeat[], metre: number) {
  const grounds: PlaySeat[][] = []
  for (const seat of seats) {
    const ground = grounds.find(
      ([{ piece }]) =>
        Math.hypot(piece.x - seat.piece.x, piece.y - seat.piece.y) <
        100 * metre,
    )
    if (ground) ground.push(seat)
    else grounds.push([seat])
  }
  return grounds
}

/** What the button says. */
export const PLAYS: Record<Ride, string> = {
  swing: 'Schaukeln',
  nest: 'Schaukeln',
  seesaw: 'Wippen',
  carousel: 'Karussell fahren',
  rocker: 'Wippen',
  slide: 'Rutschen',
  tower: 'Hochklettern',
}

/** From the seat of a figure down to its feet */
const HIP = 8
/** Seconds up the ladder of the slide and down again */
const CLIMB = 1.3,
  GLIDE = 0.9
export const SLID = CLIMB + GLIDE
/** Seconds up into the hut on stilts */
const UP = 1.5
const ROPE = 34

/** How a piece moves; `to` is how strongly, from 0 to 1. */
interface Motion {
  to: number
  turn: number
  used: boolean
}

/** Where the lower end of a swing is above its place at rest, and below it when negative. */
const swung = ({ to, turn }: Motion, rope: number) => {
  const a = Math.sin(turn) * 0.75 * to
  // Forwards it comes towards the viewer, so it is seen further down.
  return rope * (1 - Math.cos(a)) - rope * Math.sin(a) * 0.3
}
const tilt = ({ to, turn }: Motion) =>
  0.19 * (1 - to) + 0.19 * to * Math.cos(turn)

const SPEEDS: Partial<Record<Ride, number>> = {
  swing: 2.5,
  nest: 2,
  seesaw: 2.4,
  carousel: 1.5,
  rocker: 6,
}

const BLUE = ['#25598c', '#3d82c4', '#7fb6e6'],
  RED = ['#96302a', '#cf4536', '#ec7a68'],
  STEEL = ['#7b8490', '#b4bcc6', '#e2e7ec'],
  SNOW = '#f4f8fc'

const pictures = new Map<string, Canvas>()
const drawn = (key: string, w: number, h: number, draw: (g: Ctx) => void) => {
  let c = pictures.get(key)
  if (!c) pictures.set(key, (c = edged(w, h, draw).c))
  return c
}

/** The board of a swing with its ropes, `long` units below the beam. */
const board = (long: number, c: string[], sn: boolean) =>
  drawn(`board${long}${c[1]}${sn}`, 17, long + 3, (g) => {
    for (const x of [1, 15]) R(g, x, 0, 0.5, long, STEEL[0])
    R(g, 0, long, 17, 3, c[1])
    R(g, 0, long, 17, 1, sn ? SNOW : c[2])
  })

const basket = (long: number, sn: boolean) =>
  drawn(`basket${long}${sn}`, 28, long + 6, (g) => {
    for (const x of [4, 23])
      line(g, 14 + (x - 14) * 0.6, 0, x, long - 1, 0.5, '#4a3a30')
    disc(g, 14, long, 13, 5, BLUE[0])
    disc(g, 14, long - 0.5, 11, 3.5, sn ? SNOW : '#3a3f4a')
    for (let x = 5; x < 24; x += 3) R(g, x, long - 2, 0.5, 3, '#8a929e')
  })

const plank = (slope: number, sn: boolean) =>
  drawn(`plank${slope}${sn}`, 54, 22, (g) => {
    const at = (x: number) => 13 + (x - 27) * slope
    for (let x = 0; x < 54; x += 0.5) {
      R(g, x, at(x), 0.5, 3, RED[1])
      R(g, x, at(x), 0.5, 1, sn ? SNOW : RED[2])
    }
    for (const x of [13, 40]) {
      R(g, x, at(x) - 6, 1, 6, STEEL[0])
      R(g, x - 1.5, at(x) - 6, 4, 1, STEEL[1])
    }
  })

/** The floor of the roundabout; after a sixth of a turn it looks the same. */
const floor = (sixth: number, sn: boolean) =>
  drawn(`floor${sixth}${sn}`, 40, 32, (g) => {
    disc(g, 20, 21, 19, 8, BLUE[1])
    disc(g, 20, 20.5, 17, 6.5, sn ? SNOW : BLUE[2])
    for (let i = 0; i < 6; i++) {
      const a = ((i + sixth / 8) * Math.PI) / 3
      line(
        g,
        20,
        20.5,
        20 + Math.cos(a) * 16,
        20.5 + Math.sin(a) * 6,
        0.5,
        BLUE[1],
      )
    }
    R(g, 19, 3, 2, 18, STEEL[1])
    disc(g, 20, 4, 5, 2, STEEL[2])
    disc(g, 20, 4, 3.5, 1, STEEL[0])
  })

/** The little horse, its body `aside` of the spring. */
const horse = (aside: number, sn: boolean) =>
  drawn(`horse${aside}${sn}`, 26, 22, (g) => {
    for (let y = 14; y < 21; y += 2)
      R(g, 10 + (aside * (21 - y)) / 9, y, 6, 1, STEEL[y % 4 ? 0 : 1])
    const x = 3 + aside
    R(g, x + 3, 8, 13, 6, RED[1])
    R(g, x + 3, 8, 13, 1, sn ? SNOW : RED[2])
    R(g, x + 13, 2, 5, 8, RED[1])
    R(g, x + 16, 4, 4, 3, RED[2])
    R(g, x + 12, 2, 2, 6, '#f2d22e')
    R(g, x + 15, 4, 1, 1, '#2f2a2c')
    R(g, x + 10, 5, 5, 1, STEEL[2])
    R(g, x + 1, 9, 2, 5, '#f2d22e')
  })

const half = (n: number) => Math.round(n * 2) / 2

export class Playground {
  private readonly motions = new Map<Piece, Motion[]>()
  /** Since when somebody has been on a seat, in milliseconds */
  private readonly since = new Map<PlaySeat, number>()

  readonly seats: readonly PlaySeat[]

  constructor(seats: readonly PlaySeat[]) {
    this.seats = seats
    for (const { piece, ride } of seats)
      this.motions.set(
        piece,
        // Each swing moves on its own.
        Array.from({ length: ride === 'swing' ? 2 : 1 }, () => ({
          to: 0,
          turn: 0,
          used: false,
        })),
      )
  }

  private motion({ piece, n }: PlaySeat) {
    const all = this.motions.get(piece)!
    return all[n % all.length]
  }

  seatAt = (at: Seat): PlaySeat | undefined =>
    this.seats.find((s) => s.x === Math.round(at.x) && s.y === Math.round(at.y))

  /** Everything moves on; `taken` are the seats with somebody on them. */
  update(seconds: number, taken: ReadonlySet<PlaySeat>, now: number) {
    for (const seat of this.seats)
      if (!taken.has(seat)) this.since.delete(seat)
      else if (!this.since.has(seat)) this.since.set(seat, now)
    for (const all of this.motions.values()) for (const m of all) m.used = false
    for (const seat of taken) this.motion(seat).used = true
    for (const [{ ride }, all] of this.motions)
      for (const m of all) {
        m.to = m.used
          ? Math.min(1, m.to + seconds / 2)
          : Math.max(0, m.to - seconds / 1.5)
        // At rest the next one starts from the beginning.
        if (!m.to && ride !== 'carousel') m.turn = 0
        m.turn +=
          seconds * (SPEEDS[ride] ?? 0) * (ride === 'carousel' ? m.to : 1)
      }
  }

  private sat(seat: PlaySeat, now: number) {
    return (now - (this.since.get(seat) ?? now)) / 1000
  }

  /** Has the one on the slide come down? */
  down(seat: PlaySeat, now: number) {
    return seat.ride === 'slide' && this.sat(seat, now) >= SLID
  }

  /** Does the one on this seat climb a ladder, with the back to the viewer? */
  climbs(seat: PlaySeat, now: number) {
    const t = this.sat(seat, now)
    return (
      (seat.ride === 'slide' && t < CLIMB) || (seat.ride === 'tower' && t < UP)
    )
  }

  /** Where the one on this seat is seen. */
  lift(seat: PlaySeat, now: number): Lift {
    const { x, y, piece, ride, n } = seat,
      motion = this.motion(seat),
      t = this.sat(seat, now),
      /** From a place beside and above the foot of the piece */
      at = (dx: number, up: number, base = piece.y + 1) => ({
        x: piece.x + dx - x,
        y: up - (piece.y - y),
        base,
      })
    switch (ride) {
      case 'swing':
        return at(n ? 15 : -15, 14 - HIP + swung(motion, ROPE))
      case 'nest':
        return at(0, 12 - HIP + swung(motion, ROPE - 2))
      case 'seesaw': {
        const aside = n ? 13 : -13
        return at(aside * 1.3, 10 - HIP - aside * tilt(motion))
      }
      case 'carousel': {
        const a = motion.turn + (n * Math.PI) / 2 + Math.PI / 4
        return at(
          Math.cos(a) * 12,
          12 - HIP - Math.sin(a) * 4.5,
          // Who is behind the others is drawn behind them.
          piece.y + 1 + Math.sin(a) * 0.2,
        )
      }
      case 'rocker':
        return at(Math.sin(motion.turn) * 2.5 * motion.to, 14 - HIP)
      case 'slide': {
        if (t < CLIMB) return at(17, 2 + (32 * t) / CLIMB)
        const part = Math.min(1, (t - CLIMB) / GLIDE) ** 1.5
        return at(11 - 36 * part, 34 - HIP + 4 - 30 * part)
      }
      case 'tower': {
        const up = Math.min(1, t / UP)
        // At the top one stands in the hut, behind its boards.
        return at(0, 36 * up, up < 1 ? piece.y + 1 : piece.y - 1)
      }
    }
  }

  /** The parts that move, those in view. */
  items(
    view: { x: number; y: number; w: number; h: number },
    sn: boolean,
  ): Item[] {
    const items: Item[] = []
    for (const [piece, all] of this.motions) {
      const { x, y, ride } = piece
      if (
        x < view.x - 60 ||
        x > view.x + view.w + 60 ||
        y < view.y - 10 ||
        y > view.y + view.h + 90
      )
        continue
      const add = (id: object, c: Canvas, dx: number, up: number) =>
        items.push({
          id,
          c,
          x: x + dx - c.w / 2,
          // The outline takes one unit on each side.
          y: y - up - c.h + 1,
          base: y + 0.5,
        })
      all.forEach((m, i) => {
        if (ride === 'swing') {
          const up = half(swung(m, ROPE))
          add(m, board(ROPE - up, i ? BLUE : RED, sn), i ? 15 : -15, 11 + up)
        } else if (ride === 'nest') {
          const up = half(swung(m, ROPE - 2))
          add(m, basket(ROPE - up, sn), 0, 4 + up)
        } else if (ride === 'seesaw')
          add(m, plank(Math.round(tilt(m) * 50) / 50, sn), 0, 0)
        else if (ride === 'carousel')
          add(m, floor(Math.floor((m.turn / (Math.PI / 3)) * 8) % 8, sn), 0, 0)
        else if (ride === 'rocker')
          add(m, horse(half(Math.sin(m.turn) * 2.5 * m.to), sn), 0, 0)
      })
    }
    return items
  }
}

/**
 * The seats on which children of the village play, and which child it is. It is the same for
 * everybody, because it only depends on the hour.
 */
export function childrenAt(
  seats: readonly PlaySeat[],
  hour: number,
  kinds: number,
): Map<PlaySeat, number> {
  const all = new Map<PlaySeat, number>()
  const horses = seats.filter(({ ride }) => ride === 'rocker').length
  let next = Math.floor(hash(hour, 7, 3) * kinds)
  for (const seat of seats) {
    const { ride, n, x } = seat
    // One end of the seesaw is always taken, so that the player finds somebody for the other.
    if (
      (ride === 'seesaw' && !n) ||
      ((ride === 'swing' || ride === 'carousel' || ride === 'rocker') &&
        n % 2 === 0 &&
        hash(hour, x, 11) < 0.5)
    )
      // One of the little horses stays free.
      if (
        all.size < kinds &&
        !(
          ride === 'rocker' &&
          (horses < 2 || [...all.keys()].some((s) => s.ride === ride))
        )
      )
        all.set(seat, next++ % kinds)
  }
  return all
}
