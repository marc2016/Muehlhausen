/** What moves over the map asks it only this. Positions are in units. */
export interface Ground {
  blocked(x: number, y: number): boolean
  /** Is there a street or a track, where vehicles go at full speed? */
  road(x: number, y: number): boolean
  /**
   * Pushes other vehicles out of the way of one that moves from `at` to `next`.
   * Returns how fast it can go meanwhile, or 0 if there is no room.
   */
  shove?(at: Motion, next: Motion, size: Drive): number
  /** Does a closed gate stop a vehicle that moves so, with all that hangs on it? */
  bars?(from: Parked[], to: Parked[]): boolean
}

/** Something on wheels and where it is. */
export interface Parked {
  at: Pick<Motion, 'x' | 'y' | 'angle'>
  size: Pick<Drive, 'length' | 'width'>
}

/** How a kind of vehicle moves. Lengths are in units, times in seconds. */
export interface Drive {
  length: number
  width: number
  /** The top speed on streets and on open ground. */
  speed: number
  offroad: number
  /** How fast it gains speed. */
  power: number
  /** The radius of its tightest circle. */
  radius: number
  /** So light that it turns around on the spot instead of going backwards. */
  light?: true
  /** Where a trailer is hitched, along the middle; negative is at the rear. */
  hitch?: number
  /** For a trailer: how far its drawbar reaches in front of the axle. */
  eye?: number
  /** Where a trailer has its axle, along the middle; without it, in the middle. */
  axle?: number
  /** A tractor unit and its semi-trailers, which fit only each other. */
  plate?: true
}

/** What the driver does, seen from the vehicle; each from -1 to 1. */
export interface Wheel {
  /** Negative brakes and then goes backwards. */
  gas: number
  /** Positive is to the right. */
  turn: number
}

/** Help for the player: vehicles that the game drives do without. */
export interface Feel {
  /** Is full speed allowed here? Elsewhere streets are for `CALM` of it. */
  fast(x: number, y: number): boolean
}
/** So much of the top speed is driven in the streets of the village. */
const CALM = 0.68
/** Steering gets softer near the wanted direction: so much of what is left, per second. */
const EASE = 7
/** At full speed the wheel turns only this much of what it turns when slow. */
const STEADY = 0.55
/** And the vehicle turns at most so fast, in radians per second. */
const CALM_SPIN = 2.6

/** A trailer has no speed of its own. */
export interface Towed {
  at: Motion
  size: Drive
}

/** The sharpest angle between a vehicle and its trailer. */
const FOLD = 1.15

/** Where a vehicle is and how it moves; all that others need to show it. */
export interface Motion {
  /** The middle of the vehicle on the ground. */
  x: number
  y: number
  /** The direction of its front: 0 is east, a quarter turn is south. */
  angle: number
  /** Along its front; negative is backwards. */
  speed: number
}

const BRAKES = 420
const ROLLING = 110
/** Quarter turns per second would make a fast car spin; this is the limit. */
const SPIN = 3.2
/** The same for the wheel: a key is held or not, so it turns more calmly. */
const WHEEL = 2.2

/** The same angle between minus and plus half a turn. */
export const wrap = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2))

/** The place `along` in front of and `across` to the right of the middle. */
export function place(
  at: Motion,
  along: number,
  across: number,
): [number, number] {
  const c = Math.cos(at.angle),
    s = Math.sin(at.angle)
  return [at.x + along * c - across * s, at.y + along * s + across * c]
}

/** How far a point is from the edge of a vehicle; at most 0 is inside. */
export function distance(
  at: Pick<Motion, 'x' | 'y' | 'angle'>,
  size: Pick<Drive, 'length' | 'width'>,
  x: number,
  y: number,
) {
  const c = Math.cos(at.angle),
    s = Math.sin(at.angle),
    dx = x - at.x,
    dy = y - at.y,
    a = Math.abs(dx * c + dy * s) - size.length / 2,
    b = Math.abs(dy * c - dx * s) - size.width / 2
  return a < 0 && b < 0
    ? Math.max(a, b)
    : Math.hypot(Math.max(0, a), Math.max(0, b))
}

/** Is a point on a vehicle? Most are far away, which is seen without measuring. */
export function covers(at: Motion, size: Drive, x: number, y: number) {
  const far = (size.length + size.width) / 2
  return (
    Math.abs(x - at.x) <= far &&
    Math.abs(y - at.y) <= far &&
    distance(at, size, x, y) <= 0
  )
}

/** Points on the edge are at most so far apart, so that no post slips in between. */
export const GAP = 6.5
/** Points on the edge, close enough to each other that nothing is missed. */
export function rim(at: Motion, size: Drive): [number, number][] {
  const { length, width } = size,
    n = Math.ceil(length / GAP),
    m = Math.ceil(width / GAP),
    points: [number, number][] = []
  for (let i = 0; i <= n; i++)
    for (const side of [-0.5, 0.5])
      points.push(place(at, (i / n - 0.5) * length, side * width))
  for (let i = 1; i < m; i++)
    for (const end of [-0.5, 0.5])
      points.push(place(at, end * length, (i / m - 0.5) * width))
  return points
}

/** Is there room for the vehicle? */
export const hasRoom = (ground: Ground, at: Motion, size: Drive) =>
  rim(at, size).every(([x, y]) => !ground.blocked(x, y))

/** Where the trailer is once the vehicle is at `ahead`: its axle is pulled along. */
export function follow(ahead: Motion, size: Drive, { at, size: own }: Towed) {
  const [x, y] = place(ahead, size.hitch!, 0),
    [a, b] = own.axle ? place(at, own.axle, 0) : [at.x, at.y],
    angle = Math.atan2(y - b, x - a),
    eye = own.eye!
  return {
    ...at,
    angle,
    x: x - Math.cos(angle) * eye,
    y: y - Math.sin(angle) * eye,
  }
}

export const folded = (ahead: Motion, trailer: Motion) =>
  Math.abs(wrap(ahead.angle - trailer.angle)) > FOLD

/**
 * Drives for `seconds` towards the direction (dx, dy), whose length is at most
 * 1. The vehicle steers there in a curve. A direction behind it means braking
 * and then going backwards. Along an obstacle it slides. With a trailer the
 * direction backwards is that of the trailer: the vehicle steers so that it
 * gets there, which is hard to do by hand.
 *
 * With a wheel the direction does not count. Backwards the rear goes to the side
 * that the wheel is turned to, and so does the trailer.
 */
export function drive(
  ground: Ground,
  at: Motion,
  size: Drive,
  dx: number,
  dy: number,
  seconds: number,
  towed?: Towed,
  wheel?: Wheel,
  feel?: Feel,
) {
  const push = Math.min(1, Math.hypot(dx, dy)),
    calm = feel && !size.light && !feel.fast(at.x, at.y) ? CALM : 1,
    top = ground.road(at.x, at.y) ? size.speed * calm : size.offroad
  let goal = 0,
    off = 0
  if (wheel) {
    const { gas, turn } = wheel
    goal = top * gas * (turn ? 0.85 : 1)
    if (gas < 0) goal *= size.light ? 0.15 : 0.35
  } else if (push >= 0.15) {
    off = wrap(Math.atan2(dy, dx) - at.angle)
    // Once backwards, a vehicle stays so until the direction is clearly in front.
    const back = !size.light && Math.abs(off) > (at.speed < -1 ? 1.4 : 2.3)
    if (back) {
      off = wrap(off + Math.PI)
      if (towed) {
        const wrong = wrap(Math.atan2(-dy, -dx) - towed.at.angle),
          bend = Math.max(-0.6, Math.min(0.6, wrong * 1.5))
        off = wrap(towed.at.angle - bend - at.angle)
      }
      goal = -0.35 * top * push
    } else goal = top * push * Math.max(size.light ? 0.15 : 0.4, Math.cos(off))
    // While it still rolls the other way, it only brakes.
    if (goal * at.speed < -1) off = 0
  }
  const change =
    goal * at.speed < 0
      ? BRAKES
      : Math.abs(goal) > Math.abs(at.speed)
        ? size.power
        : goal
          ? BRAKES / 2
          : ROLLING
  at.speed +=
    Math.sign(goal - at.speed) *
    Math.min(change * seconds, Math.abs(goal - at.speed))
  if (!at.speed) return
  if (wheel) {
    const back = at.speed < 0
    off =
      back && towed
        ? wrap(towed.at.angle + wheel.turn * 0.5 - at.angle)
        : wheel.turn *
          WHEEL *
          (feel
            ? 1 - (1 - STEADY) * Math.min(1, Math.abs(at.speed) / size.speed)
            : 1) *
          seconds *
          (back ? -1 : 1)
  } else if (feel) off *= Math.min(1, EASE * seconds)
  const slow = size.light && Math.abs(at.speed) < 50,
    most =
      (slow
        ? 7
        : Math.min(feel ? CALM_SPIN : SPIN, Math.abs(at.speed) / size.radius)) *
      seconds,
    angle = wrap(at.angle + Math.max(-most, Math.min(most, off))),
    way = at.speed * seconds,
    ahead: Motion = {
      ...at,
      angle,
      x: at.x + Math.cos(angle) * way,
      y: at.y + Math.sin(angle) * way,
    }
  const go = (next: Motion) => {
    if (!hasRoom(ground, next, size)) return false
    const behind = towed && follow(next, size, towed)
    if (
      ground.bars?.(
        [{ at, size }, ...(towed ? [towed] : [])],
        [
          { at: next, size },
          ...(behind ? [{ at: behind, size: towed.size }] : []),
        ],
      )
    )
      return false
    if (behind) {
      if (folded(next, behind) && way < 0) return false
      if (!hasRoom(ground, behind, towed.size)) return false
      Object.assign(towed.at, behind)
    }
    Object.assign(at, next)
    return true
  }
  if (go(ahead)) return
  const pushing = ground.shove?.(at, ahead, size)
  if (pushing && go(ahead)) {
    at.speed = Math.sign(way) * Math.min(Math.abs(at.speed), pushing)
    return
  }
  // What is light is pulled back a little while it turns away.
  if (size.light && (wheel ? wheel.turn : Math.abs(off) > 0.5)) {
    const [x, y] = place(at, -1, 0)
    if (go({ ...at, x, y, angle, speed: 5 })) return
  }
  // Slides along what is in the way: a little to one side or turned away.
  const step = Math.abs(way)
  for (const [turn, side] of [
    [0.04, 0],
    [-0.04, 0],
    [0, step],
    [0, -step],
    [0.04, step],
    [-0.04, -step],
  ]) {
    const [x, y] = place({ ...at, angle }, way * 0.5, side),
      slid = { ...at, x, y, angle: wrap(at.angle + turn) }
    if (go(slid)) {
      at.speed *= 1 - 2.5 * seconds
      return
    }
  }
  // The front is stuck and the way leads to the side: back off and turn.
  if (goal > 0 && Math.abs(off) > 1.4) at.speed = -5
  else at.speed = Math.abs(at.speed) > 25 ? at.speed * -0.25 : 0
}
