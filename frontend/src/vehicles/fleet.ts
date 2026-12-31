import type { GameObjects, Scene } from 'phaser'

import { type Canvas, hash, LACK } from '../map/art'
import { type GameMap, M, type World } from '../map/map'
import { fits, type Walker } from '../map/player'
import { reduce } from '../map/reduce'
import type { TextureStore } from '../map/textures'
import { PX } from '../map/zoom'
import { CAR, CAR_MODELS } from './car'
import {
  distance,
  drive,
  type Drive,
  type Ground,
  hasRoom,
  type Motion,
  place,
} from './drive'
import { HEADINGS, paint, type Picture, type Tones } from './model'

/** From this far away the player can get in, in units. */
const REACH = 20
/** Slower than this the player can get out. */
const SLOW = 25
const DOWN = Math.PI / 2

const PAINTS = [
  ...LACK,
  { m: '#e4e4e0', r: '#fbfbf8', d: '#a9aaa8' },
  { m: '#9aa0a8', r: '#c0c5cc', d: '#666c76' },
  { m: '#3c4250', r: '#5a6274', d: '#23272f' },
].map(({ m, r, d }): Record<string, Tones> => ({
  paint: [r, m, d],
  seam: [d, d, d],
}))

export interface Vehicle extends Motion {
  size: Drive
  colour: number
}

/** Where cars stand when the game starts: car parks, garages and the start. */
export function parked(ground: Ground, world: World): Vehicle[] {
  const cars: Vehicle[] = []
  const add = (x: number, y: number, up: boolean, colour: number) => {
    const car: Vehicle = {
      x,
      y,
      angle: up ? -DOWN : DOWN,
      speed: 0,
      size: CAR,
      colour,
    }
    const free = cars.every(
      (other) => Math.hypot(other.x - x, other.y - y) > CAR.length + 4,
    )
    if (free && hasRoom(ground, car, CAR)) cars.push(car)
    return car
  }
  // At the kerb on the right-hand side, a few steps from the player.
  if (world.car) add((world.car.x + 1) * M, (world.car.y + 1) * M, true, 0)
  for (const [kind, x, y] of world.things)
    if (kind === 'car')
      add(x * M, (y - 3) * M, !((y * 10) & 1), ((x * 3 + y * 7) | 0) % 6)
  for (const { form, x, y, w, h, back } of world.buildings) {
    const luck = hash(x, y, 90),
      half = CAR.length / 2
    if (form !== 'garage' || luck > 0.6) continue
    // On the side of the street; behind the garage clear of its roof.
    const left = (x + w / 2) * M,
      top = back ? y * M - half - 14 : (y + h) * M + half + 4
    // A car in front of a garage does not stand on the street.
    if (!ground.road(left, back ? top - half : top + half))
      add(left, top, luck < 0.3, ((luck * 60) % 6) | 0)
  }
  return cars
}

/** All vehicles on the map, and the one that the player drives. */
export class Fleet implements Ground {
  readonly vehicles: Vehicle[]
  driven: Vehicle | null = null
  private leaving = false
  private readonly pictures = new Map<string, Picture>()
  private readonly shown = new Map<
    Vehicle,
    { image: GameObjects.Image; canvas: Canvas }
  >()
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly map: GameMap

  constructor(scene: Scene, store: TextureStore, map: GameMap, world: World) {
    this.scene = scene
    this.store = store
    this.map = map
    this.vehicles = []
    this.vehicles = parked(this, world)
  }

  /** Obstacles for everyone else: the map and all vehicles but the driven one. */
  blocked(x: number, y: number) {
    return (
      this.map.blocked(x, y) ||
      this.vehicles.some(
        (v) => v !== this.driven && distance(v, v.size, x, y) <= 0,
      )
    )
  }

  road(x: number, y: number) {
    return this.map.edge(1, x, y) < 4 || this.map.edge(2, x, y) < 4
  }

  near({ x, y }: Walker): Vehicle | undefined {
    let best: Vehicle | undefined,
      least = REACH
    for (const v of this.vehicles) {
      const d = distance(v, v.size, x, y)
      if (d < least) {
        least = d
        best = v
      }
    }
    return best
  }

  enter(vehicle: Vehicle) {
    this.driven = vehicle
    this.leaving = false
  }

  /** The vehicle brakes, and the player gets out as soon as it stands. */
  stop() {
    this.leaving = true
  }

  drive(x: number, y: number, seconds: number) {
    const v = this.driven!
    if (this.leaving) {
      const brake = 400 * seconds
      v.speed =
        Math.abs(v.speed) <= brake ? 0 : v.speed - Math.sign(v.speed) * brake
      drive(this, v, v.size, 0, 0, seconds)
    } else drive(this, v, v.size, x, y, seconds)
  }

  /** Puts the player beside the vehicle, on the driver's side if there is room. */
  leave(man: Walker): boolean {
    const v = this.driven
    if (!v || !this.leaving || Math.abs(v.speed) > SLOW) return false
    v.speed = 0
    this.leaving = false
    this.driven = null
    const side = v.size.width / 2 + 8,
      end = v.size.length / 2 + 8
    for (const [along, across] of [
      [2, -side],
      [2, side],
      [-12, -side],
      [-12, side],
      [-end, 0],
      [end, 0],
    ]) {
      const [x, y] = place(v, along, across)
      if (!fits(this, x, y)) continue
      Object.assign(man, { x, y, step: 0 })
      return true
    }
    // No room at all: the player stays inside.
    this.driven = v
    return false
  }

  /** Shows the vehicles in this part of the map, in units. */
  draw(view: { x: number; y: number; w: number; h: number }, coarse: number) {
    const snap = (units: number) => Math.floor((units * PX) / coarse) * coarse
    const border = 60
    for (const v of this.vehicles) {
      const shown = this.shown.get(v),
        seen =
          v.x > view.x - border &&
          v.y > view.y - border &&
          v.x < view.x + view.w + border &&
          v.y < view.y + view.h + border
      if (!seen) {
        if (shown) {
          shown.image.destroy()
          this.store.release(shown.canvas)
          this.shown.delete(v)
        }
        continue
      }
      const picture = this.picture(v),
        canvas = reduce(picture.canvas, coarse)
      let image = shown?.image
      if (canvas !== shown?.canvas) {
        const key = this.store.take(canvas)
        image = image
          ? image.setTexture(key)
          : this.scene.add.image(0, 0, key).setOrigin(0, 0)
        if (shown) this.store.release(shown.canvas)
        this.shown.set(v, { image, canvas })
      }
      image!
        .setScale(coarse)
        .setPosition(snap(v.x - picture.dx), snap(v.y - picture.dy))
        .setDepth(v.y)
    }
  }

  private picture(v: Vehicle) {
    const heading =
        ((Math.round((v.angle / Math.PI / 2) * HEADINGS) % HEADINGS) +
          HEADINGS) %
        HEADINGS,
      model = v === this.driven ? 'driven' : 'empty',
      key = `${model},${v.colour},${heading}`
    let p = this.pictures.get(key)
    if (!p)
      this.pictures.set(
        key,
        (p = paint(CAR_MODELS[model], heading, PAINTS[v.colour])),
      )
    return p
  }
}
