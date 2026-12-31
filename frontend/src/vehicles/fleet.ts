import type { GameObjects, Scene } from 'phaser'

import type { Working } from '../farm/fields'
import type { Canvas, Look } from '../map/art'
import type { GameMap, World } from '../map/map'
import { fits, type Walker } from '../map/player'
import type { Ride } from '../online/connection'
import type { Guest } from '../online/others'
import { reduce } from '../map/reduce'
import type { TextureStore } from '../map/textures'
import { PX } from '../map/zoom'
import {
  distance,
  drive,
  folded,
  follow,
  type Ground,
  hasRoom,
  place,
  type Towed,
} from './drive'
import {
  aboard,
  bedOut,
  carry,
  dropping,
  haul,
  type Load,
  loading,
  reaches,
  roped,
  seen,
  spot,
  spread,
} from './haul'
import { BEACON_HEIGHT, BEACONS } from './fire'
import { type Kind, KINDS } from './kinds'
import { type Clothes, clothes } from './rider'
import { HEADINGS, type Model, paint, type Picture } from './model'
import { parked, type Vehicle } from './parked'
import { laden, loadTones, STEPS, towTruck, WINCH } from './towtruck'

/** From this far away the player can get in, in units. */
const REACH = 20
/** Slower than this the player can get out. */
const SLOW = 25
/** The pictures of a pedal or a step change after so many units. */
const STEP = 7
/** How long a jump takes, in seconds. */
const JUMP = 0.5
/** The blue lights take turns after so many seconds. */
const FLASH = 0.28

/** The eye of a trailer has to be this close to the hitch. */
const COUPLING = 28

const workOf = (v: Vehicle) => (KINDS[v.kind] as Kind).work
/** Lets a machine down for work or lifts it; some unfold and need more room. */
function lower(v: Vehicle, down: boolean) {
  const { size, wide }: Kind = KINDS[v.kind]
  v.down = down
  v.size = down && wide ? wide : size
}
const hasBlue = (v: Vehicle) => !!(KINDS[v.kind] as Kind).blue

/** What can be done with a machine: some hang, some unfold, some only run. */
export type Lever = 'lower' | 'raise' | 'unfold' | 'fold' | 'on' | 'off'

/** A vehicle that another player moves. */
interface Lent {
  clothes: Clothes
  /** How far it has come. */
  way: number
}

/** All vehicles on the map, and the one that the player drives. */
export class Fleet implements Ground {
  readonly vehicles: Vehicle[]
  driven: Vehicle | null = null
  /** Those that other players drive or pull. */
  private lent = new Map<Vehicle, Lent>()
  private readonly wardrobe = new Map<number, Clothes>()
  /** The cars on tow trucks, and which truck has them. */
  private readonly cargo = new Map<Vehicle, Vehicle>()
  /** Tow trucks in all their shapes. */
  private readonly shapes = new Map<string, Model>()
  /** The ropes of the winches. */
  private ropes?: GameObjects.Graphics
  private leaving = false
  /** How far the driven vehicle has come, and how long it is still in the air. */
  private way = 0
  private air = 0
  /** Time for the blue lights, in seconds. */
  private time = 0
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

  /** Obstacles for everyone else: the map and all vehicles but those that
   * a player moves. */
  blocked(x: number, y: number) {
    return (
      this.map.blocked(x, y) ||
      this.vehicles.some(
        (v) =>
          v !== this.driven &&
          v !== this.driven?.tows &&
          !this.lent.has(v) &&
          !this.cargo.has(v) &&
          distance(v, v.size, x, y) <= 0,
      )
    )
  }

  road(x: number, y: number) {
    return this.map.edge(1, x, y) < 4 || this.map.edge(2, x, y) < 4
  }

  /** What the player drives, for the other players. */
  get ride(): Ride | undefined {
    const v = this.driven
    if (!v) return undefined
    return {
      vehicle: this.vehicles.indexOf(v),
      angle: v.angle,
      ...(v.blue && { blue: true }),
      ...(this.tool?.down && { work: true }),
      ...(v.tows && {
        trailer: this.vehicles.indexOf(v.tows),
        trailerAngle: v.tows.angle,
      }),
      ...(v.load && {
        load: {
          vehicle: this.vehicles.indexOf(v.load.car),
          part: Math.round(v.load.part * 100) / 100,
          ...(v.load.turned && { turned: true }),
        },
      }),
    }
  }

  /**
   * Moves the vehicles of the other players; whatever they have left stays
   * where it is. Returns who sits in one: a player whose vehicle is not to be
   * had, because this one drives it too, is shown on foot.
   */
  lend(guests: Map<number, Guest>, look: (id: number) => Look): Set<number> {
    const before = this.lent,
      seated = new Set<number>(),
      mine = [this.driven, this.driven?.tows, this.driven?.load?.car]
    this.lent = new Map()
    const free = (v?: Vehicle): v is Vehicle =>
      !!v && !mine.includes(v) && !this.lent.has(v)
    for (const [id, { x, y, ride }] of guests) {
      const v = ride && this.vehicles[ride.vehicle]
      if (!free(v) || v.size.eye) continue
      // Whoever drives a car has it, whatever truck it was on here.
      this.unload(v)
      // Before the truck drives on, so that the car stays where it was put.
      if (v.load && !ride!.load) this.putDown(v)
      const way = (before.get(v)?.way ?? 0) + Math.hypot(x - v.x, y - v.y),
        wears = this.wardrobe.get(id) ?? clothes(look(id))
      this.wardrobe.set(id, wears)
      Object.assign(v, {
        x,
        y,
        angle: ride!.angle,
        speed: 0,
        blue: hasBlue(v) && !!ride!.blue,
      })
      this.lent.set(v, { way, clothes: wears })
      if (workOf(v)) lower(v, !!ride!.work)
      seated.add(id)
      this.lendLoad(v, ride!.load, free)
      const trailer =
        ride!.trailer === undefined ? undefined : this.vehicles[ride!.trailer]
      if (!v.size.hitch || !free(trailer) || !trailer.size.eye) {
        v.tows = undefined
        continue
      }
      if (v.tows !== trailer) {
        for (const other of this.vehicles)
          if (other.tows === trailer) other.tows = undefined
        v.tows = trailer
      }
      const angle = ride!.trailerAngle ?? v.angle,
        [a, b] = place(v, v.size.hitch, 0)
      Object.assign(trailer, {
        angle,
        x: a - Math.cos(angle) * trailer.size.eye,
        y: b - Math.sin(angle) * trailer.size.eye,
      })
      if (workOf(trailer)) lower(trailer, !!ride!.work)
      this.lent.set(trailer, { way, clothes: wears })
    }
    // What someone has left is folded up again.
    for (const v of before.keys()) {
      if (this.lent.has(v)) continue
      this.rest(v)
      // A truck left in the middle of it finishes on its own.
      if (v.load) v.load.up = v.load.part > 0.5
    }
    return seated
  }

  /** Takes over what another player has on their tow truck. */
  private lendLoad(
    v: Vehicle,
    told: Ride['load'],
    free: (v?: Vehicle) => v is Vehicle,
  ) {
    const car =
        told && (KINDS[v.kind] as Kind).bed && this.vehicles[told.vehicle],
      truck = car && this.cargo.get(car)
    if (
      !car ||
      !(KINDS[car.kind] as Kind).towable ||
      !free(car) ||
      // Two trucks cannot have the same car.
      (truck && truck !== v && this.lent.has(truck))
    ) {
      if (v.load) this.putDown(v)
      return
    }
    const turned = !!told.turned
    if (v.load?.car !== car) {
      if (v.load) this.unload(v.load.car)
      this.unload(car)
      const ground = seen(v, car)
      v.load = loading(
        car,
        told.part < 0.5 && reaches(ground, car.size)
          ? ground
          : dropping(turned),
      )
      this.cargo.set(car, v)
    }
    const { load } = v,
      { part } = load
    load.turned = turned
    if (told.part < part && load.up) {
      load.up = false
      load.ground = dropping(turned)
    } else if (told.part > part) load.up = true
    load.part = Math.max(0, Math.min(1, told.part))
    carry(v, load)
  }

  /** Ends unloading, of which the last step may not have been told. */
  private putDown(truck: Vehicle) {
    const load = truck.load!
    if (load.up) load.ground = dropping(load.turned)
    load.up = false
    haul(truck, load, Infinity)
    this.unload(load.car)
  }

  /** The car belongs to no truck any more and stays where it is. */
  private unload(car: Vehicle) {
    const truck = this.cargo.get(car)
    if (truck) truck.load = undefined
    this.cargo.delete(car)
  }

  near({ x, y }: Walker): Vehicle | undefined {
    let best: Vehicle | undefined,
      least = REACH
    for (const v of this.vehicles) {
      // Nobody can ride in a trailer.
      if (v.size.eye || this.lent.has(v) || this.cargo.has(v)) continue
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
    if (workOf(vehicle)) lower(vehicle, true)
    this.air = 0
  }

  get canJump() {
    const v = this.driven
    return !!v && !!(KINDS[v.kind] as Kind).jump
  }

  /** Is the driven vehicle in the air? */
  get jumping() {
    return this.air > 0
  }

  jump() {
    if (this.canJump && !this.air) this.air = JUMP
  }

  /** The machine that the player can work with: what they pull or drive. */
  private get tool(): Vehicle | undefined {
    const v = this.driven
    return [v?.tows, v].find((one) => one && workOf(one)) ?? undefined
  }

  /** What the lever for the machine does now. */
  get lever(): Lever | null {
    const { tool } = this
    if (!tool) return null
    const { wide, up }: Kind = KINDS[tool.kind]
    if (wide) return tool.down ? 'fold' : 'unfold'
    if (!up) return tool.down ? 'off' : 'on'
    return tool.down ? 'raise' : 'lower'
  }

  /** Returns whether there was room for it. */
  pullLever(): boolean {
    const { tool } = this
    if (!tool) return false
    lower(tool, !tool.down)
    if (!tool.down || hasRoom(this, tool, tool.size)) return true
    lower(tool, false)
    return false
  }

  /** All machines that are at work now, those of other players too. */
  working(): Working[] {
    const { driven } = this
    return [driven, driven?.tows, ...this.lent.keys()].flatMap((v) => {
      const work = v?.down && workOf(v)
      return work ? [{ ...work, along: work.at, at: v }] : []
    })
  }

  /** A machine that nobody uses takes no more room than it needs. */
  private rest(v?: Vehicle) {
    if (v && workOf(v)) lower(v, false)
  }

  get canFlash() {
    return !!this.driven && hasBlue(this.driven)
  }

  /** Switches the blue lights; they stay as they are when the player leaves. */
  flash() {
    if (this.canFlash) this.driven!.blue = !this.driven!.blue
  }

  tick(seconds: number) {
    this.time += seconds
    for (const [car, truck] of this.cargo) {
      const load = truck.load!
      if (this.lent.has(truck) || (load.up && load.part === 1)) continue
      if (haul(truck, load, seconds)) this.unload(car)
    }
  }

  private get phase() {
    return Math.floor(this.time / FLASH) % 2
  }

  /** Where blue lights shine at this moment, in units. */
  beacons(): [number, number][] {
    return this.vehicles
      .filter((v) => v.blue)
      .map((v) => {
        const [along, across] = BEACONS[this.phase],
          [x, y] = place(v, along, across)
        return [x, y - BEACON_HEIGHT]
      })
  }

  /** The vehicle brakes, and the player gets out as soon as it stands. */
  stop() {
    this.leaving = true
  }

  drive(x: number, y: number, seconds: number) {
    const v = this.driven!
    this.air = Math.max(0, this.air - seconds)
    this.way += Math.abs(v.speed) * seconds
    // The truck has to stand while its bed is down.
    if (this.hauling) return
    if (this.leaving) {
      const brake = 400 * seconds
      v.speed =
        Math.abs(v.speed) <= brake ? 0 : v.speed - Math.sign(v.speed) * brake
      drive(this, v, v.size, 0, 0, seconds, this.towed)
    } else drive(this, v, v.size, x, y, seconds, this.towed)
    if (v.load) carry(v, v.load)
  }

  private get towed(): Towed | undefined {
    const at = this.driven?.tows
    return at && { at, size: at.size }
  }

  /** Is a car on its way onto the driven truck or off it? */
  get hauling() {
    const load = this.driven?.load
    return !!load && !(load.up && load.part === 1)
  }

  /** A car behind the driven truck that there is room to pull up. */
  private towable(): Load | undefined {
    const truck = this.driven!
    for (const car of this.vehicles) {
      if (!(KINDS[car.kind] as Kind).towable) continue
      if (this.lent.has(car) || this.cargo.has(car)) continue
      const ground = seen(truck, car)
      if (!reaches(ground, car.size)) continue
      const load = loading(car, ground)
      if (this.clear(truck, load)) return load
    }
    return undefined
  }

  /** Is there room for the bed and for the car all the way? */
  private clear(truck: Vehicle, load: Load): boolean {
    const { car } = load,
      others: Ground = {
        road: () => false,
        blocked: (x, y) =>
          this.map.blocked(x, y) ||
          this.vehicles.some(
            (v) =>
              v !== truck &&
              v !== car &&
              !this.cargo.has(v) &&
              distance(v, v.size, x, y) <= 0,
          ),
      }
    if (!hasRoom(others, ...spread(truck, truck.size))) return false
    for (let part = 0; part <= 1; part += 0.05) {
      const at = { ...car }
      carry(truck, { ...load, car: at, part })
      if (!hasRoom(others, at, car.size)) return false
    }
    return true
  }

  /** What the player can do with a trailer or a car here. */
  get coupling(): 'hitch' | 'unhitch' | 'load' | 'unload' | null {
    const v = this.driven
    if (!v || Math.abs(v.speed) > SLOW) return null
    if ((KINDS[v.kind] as Kind).bed) {
      if (this.hauling) return null
      if (!v.load) return this.towable() ? 'load' : null
      const { turned } = v.load,
        down = { ...v.load, ground: dropping(turned) }
      return this.clear(v, down) ? 'unload' : null
    }
    return v.tows ? 'unhitch' : this.trailer() ? 'hitch' : null
  }

  /** A trailer whose drawbar is at the hitch of the driven vehicle. */
  private trailer() {
    const v = this.driven!,
      { hitch } = v.size
    if (!hitch) return undefined
    const [x, y] = place(v, hitch, 0)
    return this.vehicles.find((t) => {
      const { eye } = t.size
      if (!eye || this.lent.has(t) || folded(v, t)) return false
      const [a, b] = place(t, eye, 0)
      return Math.hypot(a - x, b - y) < COUPLING
    })
  }

  couple() {
    const v = this.driven,
      what = this.coupling
    if (!v || !what) return
    if (what === 'load') {
      v.speed = 0
      v.load = this.towable()!
      this.cargo.set(v.load.car, v)
      return
    }
    if (what === 'unload') {
      v.speed = 0
      const { turned } = v.load!
      Object.assign(v.load!, { up: false, ground: dropping(turned) })
      return
    }
    if (v.tows) {
      this.rest(v.tows)
      v.tows = undefined
      return
    }
    // The last bit to the hitch the trailer is pulled by hand.
    const trailer = this.trailer()!
    v.tows = trailer
    const at = follow(v, v.size, this.towed!)
    if (!hasRoom(this, at, trailer.size)) {
      v.tows = undefined
      return
    }
    Object.assign(trailer, at)
    // What needs no more room is ready for work at once.
    if (workOf(trailer)) lower(trailer, !(KINDS[trailer.kind] as Kind).wide)
  }

  /** Puts the player beside the vehicle, on the driver's side if there is room. */
  leave(man: Walker): boolean {
    const v = this.driven
    if (
      !v ||
      !this.leaving ||
      Math.abs(v.speed) > SLOW ||
      this.air ||
      this.hauling
    )
      return false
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
      this.rest(v)
      this.rest(v.tows)
      return true
    }
    // No room at all: the player stays inside.
    this.driven = v
    return false
  }

  /** Shows the vehicles in this part of the map, in units. */
  draw(view: { x: number; y: number; w: number; h: number }, coarse: number) {
    const snap = (units: number) => Math.floor((units * PX) / coarse) * coarse
    const border = 95
    this.drawRopes(coarse)
    for (const v of this.vehicles) {
      const shown = this.shown.get(v),
        load = this.cargo.get(v)?.load,
        inView =
          // On the bed it is part of the picture of the truck.
          !(load && aboard(load)) &&
          v.x > view.x - border &&
          v.y > view.y - border &&
          v.x < view.x + view.w + border &&
          v.y < view.y + view.h + border
      if (!inView) {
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
        .setPosition(
          snap(v.x - picture.dx),
          snap(v.y - picture.dy - (load ? spot(load).high : 0)),
        )
        // Nothing of the truck hides the car that it pulls up.
        .setDepth(load ? Math.max(v.y, this.cargo.get(v)!.y + 0.2) : v.y)
    }
  }

  /** The ropes from the winches to the cars that they pull. */
  private drawRopes(coarse: number) {
    this.ropes?.clear()
    for (const [car, truck] of this.cargo) {
      const load = truck.load!
      if (!roped(load)) continue
      this.ropes ??= this.scene.add.graphics()
      const { high } = spot(load),
        front = ((load.turned ? -1 : 1) * car.size.length) / 2,
        [x, y] = place(truck, WINCH[0], 0),
        [a, b] = place(car, front, 0),
        from = [x * PX, (y - WINCH[1]) * PX],
        to = [a * PX, (b - high - 4) * PX],
        n = Math.ceil(
          Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])) /
            coarse,
        )
      this.ropes.setDepth(truck.y + 0.1).fillStyle(0x34323c)
      for (let i = 0; i <= n; i++) {
        const [u, v] = [0, 1].map(
          (k) =>
            Math.floor((from[k] + ((to[k] - from[k]) * i) / n) / coarse) *
            coarse,
        )
        this.ropes.fillRect(u, v, coarse, coarse)
      }
    }
  }

  private picture(v: Vehicle) {
    const heading =
        ((Math.round((v.angle / Math.PI / 2) * HEADINGS) % HEADINGS) +
          HEADINGS) %
        HEADINGS,
      kind: Kind = KINDS[v.kind],
      [name, model] = this.pose(v, kind),
      worn = this.lent.get(v)?.clothes,
      light = kind.blue && (v.blue ? this.phase : kind.blue.length - 1),
      key = `${v.kind},${name},${v.colour},${heading},${worn?.key ?? ''},${light},${v.load?.car.colour ?? ''}`
    let p = this.pictures.get(key)
    if (!p)
      this.pictures.set(
        key,
        (p = paint(model, heading, {
          ...kind.colours[v.colour],
          ...(v.load &&
            loadTones(
              (KINDS[v.load.car.kind] as Kind).colours[v.load.car.colour],
            )),
          ...worn?.tones,
          ...(light !== undefined && kind.blue![light]),
        })),
      )
    return p
  }

  private pose(v: Vehicle, kind: Kind): [string, Model] {
    const { empty, driven, jump, up, rest } = kind,
      lent = this.lent.get(v),
      own = v === this.driven || v === this.driven?.tows
    if (kind.bed) return this.truck(v, own || !!lent)
    if (!own && !lent) return ['empty', empty]
    if (up && !v.down) return ['up', up]
    if (rest && own && Math.abs(this.driven!.speed) < 5) return ['rest', rest]
    if (!lent && jump && this.air) {
      const i = Math.floor((1 - this.air / JUMP) * jump.length)
      return [`jump${i}`, jump[i]]
    }
    const i = Math.floor((lent?.way ?? this.way) / STEP) % driven.length
    return [`driven${i}`, driven[i]]
  }

  /** A tow truck with its bed where it is now, and with the car on it. */
  private truck({ load }: Vehicle, driven: boolean): [string, Model] {
    const step = load ? Math.round(bedOut(load.part) * STEPS) : 0,
      out = step / STEPS,
      on = load && aboard(load) ? load : undefined,
      name = `${driven},${step},${on ? `${on.car.kind},${on.turned}` : ''}`
    let model = this.shapes.get(name)
    if (!model) {
      model = towTruck(driven, out)
      if (on) {
        const { empty, colours }: Kind = KINDS[on.car.kind]
        model = laden(model, empty, colours[0], on.turned, out)
      }
      this.shapes.set(name, model)
    }
    return [name, model]
  }
}
