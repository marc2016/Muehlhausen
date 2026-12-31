import { type Drive, type Motion, place, wrap } from './drive'
import type { Vehicle } from './parked'
import { FOOT, onBed, SLIDE, lift } from './towtruck'

/** Where a car is as seen from the truck: along it, to its right, and turned. */
export interface Spot {
  along: number
  across: number
  turn: number
}

/** A car on a tow truck or on the way onto it or off it. */
export interface Load {
  car: Vehicle
  /** 0 is on the ground, 1 on the bed and ready to go. */
  part: number
  /** Which way it goes: onto the truck or off it. */
  up: boolean
  /** Does its front point to the back of the truck? */
  turned: boolean
  /** Where it stood or will stand on the ground. */
  ground: Spot
}

/** How long loading takes, in seconds. */
const TIME = 5
/** Until this part of the time the bed comes down, from the other on it goes up. */
const DOWN = 0.22
const UP = 0.8
/** The car is straight behind the truck after this part of the pull. */
const STRAIGHT = 0.4
/** A car can be this far behind the middle of the truck, and to one side. */
const ROPE = 125
const ASIDE = 34

/** Where a car is put down, clear of the bed; a long one further away. */
export const DROP = -84
const CLEAR = -63

const { abs, cos, max, min, PI, sin } = Math
const smooth = (t: number) => t * t * (3 - 2 * t)

/** How far the bed is out, from 0 to 1. */
export const bedOut = (part: number) =>
  part < DOWN ? part / DOWN : part > UP ? max(0, (1 - part) / (1 - UP)) : 1

/** Does the car lie firmly on the bed, which may still move? */
export const aboard = ({ part }: Load) => part >= UP

/** Is the rope between the winch and the car? */
export const roped = ({ part }: Load) => part >= DOWN && part < UP

/** Where the car is at this moment, and how high above the ground. */
export function spot(load: Load): Spot & { high: number } {
  const { part, ground, turned } = load,
    end = turned ? PI : 0,
    out = bedOut(part)
  if (part >= UP) {
    const along = onBed(out)
    return { along, across: 0, turn: end, high: lift(along, out) }
  }
  const pull = smooth(max(0, (part - DOWN) / (UP - DOWN))),
    askew = 1 - smooth(min(1, pull / STRAIGHT)),
    along = ground.along + (onBed(1) - ground.along) * pull
  return {
    along,
    across: ground.across * askew,
    turn: end + wrap(ground.turn - end) * askew,
    high: pull ? lift(along, 1) : 0,
  }
}

/** Where a car stands as seen from the truck. */
export function seen(truck: Motion, car: Motion): Spot {
  const c = cos(truck.angle),
    s = sin(truck.angle),
    dx = car.x - truck.x,
    dy = car.y - truck.y
  return {
    along: dx * c + dy * s,
    across: dy * c - dx * s,
    turn: wrap(car.angle - truck.angle),
  }
}

/** Is a car behind the truck, where the rope reaches it? */
export function reaches({ along, across, turn }: Spot, size: Drive) {
  const half = (abs(cos(turn)) * size.length + abs(sin(turn)) * size.width) / 2
  return along + half <= FOOT && along >= -ROPE && abs(across) <= ASIDE
}

export const loading = (car: Vehicle, ground: Spot): Load => ({
  car,
  part: 0,
  up: true,
  turned: abs(ground.turn) > PI / 2,
  ground,
})

/** Where a car is put down that lies on the bed this way round. */
export const dropping = (turned: boolean, { length }: Drive): Spot => ({
  along: min(DROP, CLEAR - length / 2),
  across: 0,
  turn: turned ? PI : 0,
})

/** Puts the car where it belongs now that the truck is here. */
export function carry(truck: Motion, load: Load) {
  const { along, across, turn } = spot(load),
    [x, y] = place(truck, along, across)
  Object.assign(load.car, {
    x,
    y,
    angle: wrap(truck.angle + turn),
    speed: 0,
  })
}

/** Goes on with loading; returns whether the car now stands on the ground. */
export function haul(truck: Motion, load: Load, seconds: number): boolean {
  const by = seconds / TIME
  load.part = max(0, min(1, load.part + (load.up ? by : -by)))
  carry(truck, load)
  return !load.up && load.part === 0
}

/** The ground that the truck covers while its bed is down. */
export function spread(truck: Motion, size: Drive): [Motion, Drive] {
  const [x, y] = place(truck, -SLIDE / 2, 0)
  return [
    { ...truck, x, y },
    { ...size, length: size.length + SLIDE },
  ]
}
