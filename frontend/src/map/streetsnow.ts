import type { GameObjects, Scene } from 'phaser'

import { type Canvas, hash, noise, raw, rgb, SEASONS } from './art'
import type { VillageClock } from './calendar'
import type { Clearing } from './clearing'
import type { View } from './life'
import { CHUNK, GameMap, M } from './map'
import { GAP } from './rounds'
import { spanOf } from './paint'
import type { Steps } from './scout'
import type { Service } from './service'
import type { TextureStore } from './textures'
import { PX } from './zoom'

/** The salt keeps a street free for so many seconds. */
export const SALT = 60
/** After so many seconds of the hardest snow a street is white. */
const FULL = 400
/** The snowfall is looked at every so many seconds, for so long back. */
const STEP = 2
const BACK = 960

/** Rain washes the snow away so many times faster than it falls. */
const MELT = 2

/** What the snow on the streets needs of the clock. */
type Sky = Pick<VillageClock, 'weatherOf' | 'version'>

/** How much snow has fallen lately, which follows from the clock. */
export class Fallen {
  private readonly clock: Sky
  private version = ''
  /** What each step of time adds to the snow, or takes from it. */
  private readonly steps = new Map<number, number>()
  /** How white a street is that was cleared so many steps ago. */
  private table = new Float32Array(BACK / STEP + 1)
  private last = NaN

  constructor(clock: Sky) {
    this.clock = clock
  }

  /** `time` is in seconds, as for the vehicles. */
  update(time: number) {
    const now = Math.floor(time / STEP),
      { version } = this.clock
    if (now === this.last && version === this.version) return
    if (version !== this.version) this.steps.clear()
    this.last = now
    this.version = version
    let sum = 0,
      most = 0
    for (let back = 0; back < this.table.length; back++) {
      // Rain takes away only snow that lies there, so the best start counts.
      this.table[back] = Math.min(1, most / FULL)
      const at = now - back
      let s = this.steps.get(at)
      if (s === undefined) {
        const { snow, rain } = this.clock.weatherOf(at * STEP * 1000)
        this.steps.set(at, (s = snow - rain * MELT))
      }
      sum += s * STEP
      most = Math.max(most, sum)
    }
    for (const at of this.steps.keys())
      if (at <= now - this.table.length) this.steps.delete(at)
  }

  /** How white a street is, from 0 to 1, that was cleared `age` seconds ago. */
  cover(age: number) {
    const at = Math.max(0, age - SALT) / STEP,
      i = Math.min(this.table.length - 2, Math.floor(at)),
      t = Math.min(1, at - i)
    return this.table[i] * (1 - t) + this.table[i + 1] * t
  }
}

/** Streets that nobody clears are always about so white. */
const UNCLEARED = 0.62
/** Milliseconds between two pictures of a piece, near a vehicle and elsewhere. */
const QUICK = 50
const IDLE = 2000
/** Milliseconds of each picture for new pieces and for those that only change slowly. */
const BUDGET = 3
/** The blade is so far in front of the point on the round. */
const BLADE = 37
/** So many times of clearing are kept for each place. */
const PASSES = 3
/** The wheels run so far beside the middle of a vehicle. */
const WHEEL = 8

const list = (tones: readonly string[]) => tones.map(rgb)
const WHITE = list(SEASONS.winter.g),
  SLUSH = list(['#b4c2d6', '#c6d3e4'])

interface Tile {
  /** How much snow each pixel needs to turn white, times 200; 0 is no street. */
  needs: Uint8Array
  /** Where the street shows, as it was drawn last. */
  bare: Uint8Array
  /** Places on a grid of `side` squares: the times of the round when each is cleared. */
  times: Float32Array
  side: number
  canvas: Canvas
  image: GameObjects.Image
  x: number
  y: number
  coarse: number
  drawn: number
  /** Was a vehicle near when it was drawn? */
  busy: boolean
}

/** The snow on the streets, as pictures above the ground. */
export class StreetSnow {
  private readonly tiles = new Map<string, Tile | null>()
  /** Which points of the round are near each piece of ground. */
  private readonly near = new Map<string, number[]>()
  /** The pieces that are being worked out. */
  private readonly begun = new Map<string, Steps<Tile | null>>()
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly map: GameMap
  private readonly service: Service
  private readonly clearing: Clearing

  constructor(
    scene: Scene,
    store: TextureStore,
    map: GameMap,
    service: Service,
    clearing: Clearing,
  ) {
    this.scene = scene
    this.store = store
    this.map = map
    this.service = service
    this.clearing = clearing
    const { x, y, length } = service.round
    for (let i = 0; i < length; i++)
      for (let v = Math.floor((y[i] - 48) / CHUNK); v * CHUNK < y[i] + 48; v++)
        for (
          let u = Math.floor((x[i] - 48) / CHUNK);
          u * CHUNK < x[i] + 48;
          u++
        ) {
          const key = `${u},${v}`,
            at = this.near.get(key)
          if (at) at.push(i)
          else this.near.set(key, [i])
        }
  }

  /** While the map is still `dark`, all that is in view is made at once. */
  draw(view: View, coarse: number, fallen: Fallen, now: number, dark = false) {
    const until = performance.now() + BUDGET,
      { map, tiles, begun } = this,
      span = spanOf(coarse),
      missing: [u: number, v: number][] = [],
      u0 = Math.floor(view.x / span),
      v0 = Math.floor(view.y / span),
      u1 = Math.ceil((view.x + view.w) / span),
      v1 = Math.ceil((view.y + view.h) / span)
    let ahead: [u: number, v: number] | undefined
    for (let v = v0 - 1; v <= v1; v++)
      for (let u = u0 - 1; u <= u1; u++) {
        if (
          (u + 1) * span <= map.left * M ||
          v < 0 ||
          u * span >= map.right * M ||
          v * span >= map.H * M
        )
          continue
        const outside = u < u0 || v < v0 || u >= u1 || v >= v1,
          key = `${u},${v},${coarse}`,
          tile = tiles.get(key)
        if (tile === undefined) {
          if (!outside) missing.push([u, v])
          // Those beside the view are made ready one by one.
          else if (!ahead || begun.has(key)) ahead = [u, v]
          continue
        }
        if (!tile || outside) continue
        // Once more after the vehicle has left, so that nothing stays half cleared.
        const busy = this.visited(tile),
          since = now - tile.drawn
        if (
          since > (busy || tile.busy ? QUICK * coarse : IDLE) &&
          (busy || tile.busy || performance.now() < until)
        )
          this.paint(tile, fallen, now)
      }
    for (const [u, v] of missing)
      this.goOn(u, v, coarse, fallen, now, dark ? Infinity : until)
    if (ahead) this.goOn(...ahead, coarse, fallen, now, until)
    const far = 2 * span,
      away = (key: string) => {
        const [u, v, c] = key.split(',').map(Number)
        return (
          c !== coarse ||
          u * span < view.x - far ||
          v * span < view.y - far ||
          u * span > view.x + view.w + far ||
          v * span > view.y + view.h + far
        )
      }
    for (const key of begun.keys()) if (away(key)) begun.delete(key)
    for (const [key, tile] of tiles)
      if (away(key)) {
        if (tile) this.hide(tile)
        tiles.delete(key)
      }
  }

  /** Works on a piece that is not there yet, and shows it once it is ready. */
  private goOn(
    u: number,
    v: number,
    coarse: number,
    fallen: Fallen,
    now: number,
    until: number,
  ) {
    const key = `${u},${v},${coarse}`
    let steps = this.begun.get(key)
    while (performance.now() < until) {
      if (!steps) this.begun.set(key, (steps = this.make(u, v, coarse)))
      const { done, value } = steps.next()
      if (!done) continue
      this.begun.delete(key)
      this.tiles.set(key, value)
      if (value) this.paint(value, fallen, now)
      return
    }
  }

  /** Is a vehicle on this piece, or close to it? */
  private visited({ x, y, coarse }: Tile) {
    const span = spanOf(coarse)
    return [
      ...this.service.vehicles.flatMap(({ away, spot }) =>
        away ? [] : [spot],
      ),
      ...this.clearing.ploughs,
    ].some(
      (at) =>
        at.x > x - 60 &&
        at.y > y - 60 &&
        at.x < x + span + 60 &&
        at.y < y + span + 60,
    )
  }

  /**
   * Tells of the pixels of a piece of ground, counted in pixels of the art from
   * its corner, whether bare street shows there. Null if it is not drawn yet.
   */
  bareAt(x: number, y: number, coarse: number) {
    const span = spanOf(coarse),
      u = Math.floor(x / span),
      v = Math.floor(y / span),
      tile = this.tiles.get(`${u},${v},${coarse}`)
    if (tile === undefined) return null
    if (!tile) return () => false
    const { bare, canvas } = tile,
      left = (x - tile.x) * PX,
      top = (y - tile.y) * PX
    return (X: number, Y: number) =>
      bare[
        Math.floor((top + Y) / coarse) * canvas.width +
          Math.floor((left + X) / coarse)
      ] === 1
  }

  clear() {
    for (const tile of this.tiles.values()) if (tile) this.hide(tile)
    this.tiles.clear()
    this.begun.clear()
  }

  private hide({ image, canvas }: Tile) {
    image.destroy()
    this.store.release(canvas)
  }

  /** Works out what does not change, row by row; null where there is no street. */
  private *make(u: number, v: number, coarse: number): Steps<Tile | null> {
    const { map } = this,
      span = spanOf(coarse),
      x0 = u * span,
      y0 = v * span,
      n = (span * PX) / coarse,
      side = Math.min(CHUNK, n),
      cell = span / side,
      each = n / side,
      needs = new Uint8Array(n * n),
      times = new Float32Array(side * side * PASSES).fill(NaN),
      rails = map.near(map.world.rails, x0, y0, span, span, 10)
    let any = false
    for (let j = 0; j < side; j++) {
      yield 1
      for (let i = 0; i < side; i++) {
        const x = x0 + (i + 0.5) * cell,
          y = y0 + (j + 0.5) * cell
        if (map.edge(1, x, y) > 1.5 || map.edge(0, x, y) < -4) continue
        if (rails.length && GameMap.along(rails, x, y)[0] < 10) continue
        const points =
            this.near.get(
              `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`,
            ) ?? [],
          track = this.passes(points, x, y, times, (j * side + i) * PASSES)
        for (let b = 0; b < each; b++)
          for (let a = 0; a < each; a++) {
            const X = i * each + a,
              Y = j * each + b,
              px = x0 + ((X + 0.5) * coarse) / PX,
              py = y0 + ((Y + 0.5) * coarse) / PX,
              r = map.paved(px, py)
            if (r > -0.4) continue
            let need =
              0.08 +
              noise(px, py, 13, 61) * 0.5 +
              noise(px, py, 4, 62) * 0.22 +
              hash(px * 2, py * 2, 63) * 0.14
            // It begins at the kerb and stays away longest where wheels run.
            need *= Math.min(1, 0.35 - r * 0.07)
            if (track) need += 0.22
            needs[Y * n + X] = Math.max(1, Math.min(255, need * 200))
            any = true
          }
      }
    }
    if (!any) return null
    // Painting it takes as long as some rows.
    yield 1
    const [canvas] = raw(n, n)
    canvas.w = canvas.h = span
    const image = this.scene.add
      .image(x0 * PX, y0 * PX, this.store.take(canvas))
      .setOrigin(0)
      .setScale(coarse)
      .setDepth(-0.95)
    return {
      needs,
      bare: new Uint8Array(n * n),
      times,
      side,
      canvas,
      image,
      x: x0,
      y: y0,
      coarse,
      drawn: 0,
      busy: false,
    }
  }

  /** Notes when a place is cleared. Returns whether wheels run over it. */
  private passes(
    points: number[],
    x: number,
    y: number,
    times: Float32Array,
    to: number,
  ) {
    const { round } = this.service
    let count = 0,
      before = -99,
      best = 0,
      track = false
    for (const i of points) {
      const dx = x - round.x[i],
        dy = y - round.y[i]
      if (dx * dx + dy * dy > 1200) continue
      const c = Math.cos(round.angle[i]),
        s = Math.sin(round.angle[i]),
        along = dx * c + dy * s,
        across = dy * c - dx * s
      // To the right the snow is pushed as far as the kerb.
      if (Math.abs(along) > GAP || across < -14 || across > 26) continue
      const same = i - before < 12
      if (same && Math.abs(along) >= best) continue
      if (!same && count === PASSES) break
      if (!same) count++
      before = i
      best = Math.abs(along)
      if (Math.abs(Math.abs(across) - WHEEL) < 2) track = true
      // The blade is slanted, and ahead of the point on the round.
      const lead = (BLADE - across * 0.24 - along) / GAP,
        j = Math.max(0, Math.min(round.length - 1, i - Math.round(lead)))
      times[to + count - 1] = round.time[j]
    }
    return track
  }

  private paint(tile: Tile, fallen: Fallen, now: number) {
    const { needs, bare, times, side, canvas, coarse } = tile,
      n = canvas.width,
      each = n / side,
      g = canvas.getContext('2d')!,
      id = g.createImageData(n, n),
      D = id.data,
      { service, clearing } = this,
      span = spanOf(coarse),
      unit = span / side
    tile.drawn = now
    tile.busy = this.visited(tile)
    for (let j = 0; j < side; j++)
      for (let i = 0; i < side; i++) {
        const cell = j * side + i,
          first = needs[j * each * n + i * each]
        if (!first && each === 1) continue
        let age = Infinity
        for (let k = 0; k < PASSES; k++) {
          const at = times[cell * PASSES + k]
          if (at === at) age = Math.min(age, service.age(at))
        }
        age = Math.min(
          age,
          clearing.age(tile.x + (i + 0.5) * unit, tile.y + (j + 0.5) * unit),
        )
        const known = age < Infinity,
          cover = (known ? fallen.cover(age) : UNCLEARED) * 200,
          wet = known ? Math.max(0, 1 - age / 60) : 0
        for (let b = 0; b < each; b++)
          for (let a = 0; a < each; a++) {
            const X = i * each + a,
              Y = j * each + b,
              need = needs[Y * n + X],
              o = (Y * n + X) * 4
            if (!need) continue
            bare[Y * n + X] = cover > need ? 0 : 1
            if (cover > need) {
              const h = hash(
                  tile.x * PX + X * coarse,
                  tile.y * PX + Y * coarse,
                  4,
                ),
                deep = cover - need,
                c =
                  deep < 10
                    ? SLUSH[h < 0.5 ? 0 : 1]
                    : WHITE[h < 0.12 ? 1 : h > 0.95 ? 2 : 0]
              D[o] = c[0]
              D[o + 1] = c[1]
              D[o + 2] = c[2]
              D[o + 3] = deep < 5 ? 150 : 255
            } else if (wet) {
              // Wet asphalt with grains of salt
              const salt =
                age > 0.7 &&
                hash(tile.x * PX + X * coarse, tile.y * PX + Y * coarse, 64) >
                  0.93
              if (salt) {
                D[o] = D[o + 1] = 244
                D[o + 2] = 255
                D[o + 3] = 235 * Math.min(1, wet * 1.6)
              } else {
                D[o] = 24
                D[o + 1] = 30
                D[o + 2] = 52
                D[o + 3] = 80 * Math.min(1, wet * 1.5)
              }
            }
          }
      }
    g.putImageData(id, 0, 0)
    tile.image.texture.source[0].update()
  }
}
