import { type Canvas, hash, type Look, raw } from '../map/art'
import { craft, CRAFT, LAMP } from './craft'
import { catfish, fish, jelly } from './fish'
import { cone, glow, REACH, TILTS } from './light'
import { blend, type Ink, parts, ramp, stepped } from './pixels'
import { Rock, type View } from './rock'
import { floating, JELLIES, once, scenery, swimming, train } from './scenery'
import type { Sub } from './sub'
import {
  ammonite,
  angler,
  bathtub,
  bell,
  bottle,
  chest,
  clam,
  crown,
  crystals,
  type Drawn,
  duck,
  egg,
  gnome,
  house,
  key,
  mammoth,
  mound,
  pitLamp,
  sign,
  tractor,
  wagon,
} from './things'
import {
  DEEP,
  FINDS,
  isLocked,
  level,
  METRE,
  PLACES,
  room,
  secretAt,
  SECRETS,
  skyAbove,
  START,
  SURFACE,
  VENTS,
} from './world'

const { abs, floor, max, min, round, sin } = Math

/** Half the width of the hole in the ice. */
export const HOLE = 92

const WATER: [number, string][] = [
  [0, '#62c4cf'],
  [5, '#45a5be'],
  [14, '#2f83a8'],
  [26, '#235f8c'],
  [42, '#1f4f80'],
  [80, '#20406e'],
  [140, '#1c2f5a'],
]
const DARKNESS = '#0a1430'

/** The picture of each find, as it lies there; `taken` once the arm fetched it. */
const LOOKS: ((time: number, taken: boolean) => Drawn | null)[] = [
  (_, taken) => once(`chest${!taken}`, () => chest(!taken)),
  () => once('tractor', tractor),
  (time) => {
    const wheel = floor((time * 5) % 6) / 6
    return once(`mill${wheel}`, () =>
      house({ w: 76, roof: 'red', lit: true, wheel, s: 3 }),
    )
  },
  train,
  () => once('wagonfull', () => wagon(true)),
  (_, taken) => (taken ? null : once('pitlamp', pitLamp)),
  (_, taken) =>
    taken ? null : once('bluecrystal', () => crystals('cyan', 3, 1, 1, 4)),
  () => once('mammoth', mammoth),
  () => once('ammonite', ammonite),
  (time) => {
    const shut = sin(time * 1.3) > 0.3 ? 1 : 0
    return once(`queen${shut}`, () => {
      const c = jelly(42, '#ffe0fa', '#b85ac8', shut)
      return { c, x: round(c.width / 2), y: 50 }
    })
  },
  (time) => {
    const n = floor(time * 4) % 4
    return once(`catfish${n}`, () => {
      const c = catfish(n)
      return { c, x: round(c.width / 2), y: 30 }
    })
  },
  () => once('spring', () => mound(true)),
  (_, taken) => once(`clam${!taken}`, () => clam(!taken)),
  (_, taken) => once(`chest${!taken}`, () => chest(!taken)),
  (_, taken) => (taken ? null : once('bottle', bottle)),
  (_, taken) => (taken ? null : once('gnome', gnome)),
  (_, taken) => (taken ? null : once('key', key)),
  () => once('bathtub', bathtub),
  () => null,
  () => once('bell', bell),
  (_, taken) => (taken ? null : once('egg', egg)),
  (_, taken) => (taken ? null : once('crown', crown)),
]

/** A small picture of a find for the log; only its shape as long as it is not `known`. */
export function portrait(n: number, known: boolean): HTMLCanvasElement {
  const size = 48,
    c = document.createElement('canvas'),
    g = c.getContext('2d')!,
    // The disco is best known by one of its guests.
    from = LOOKS[n](0, false)?.c ?? jelly(14, JELLIES[0][0], JELLIES[0][1], 0),
    part = min(1, size / from.width, size / from.height),
    w = round(from.width * part),
    h = round(from.height * part)
  c.width = c.height = size
  g.imageSmoothingEnabled = part < 1
  g.drawImage(from, round((size - w) / 2), round((size - h) / 2), w, h)
  if (!known) {
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = '#5a3c2c'
    g.fillRect(0, 0, size, size)
  }
  return c
}

/** Where a find is now: the jellyfish queen and the catfish swim about. */
export function findAt(n: number, time: number) {
  const { x, y } = PLACES[n]
  if (n === 9)
    return { x: x + sin(time * 0.11) * 90, y: y + sin(time * 0.5) * 22 }
  if (n === 10)
    return { x: x + sin(time * 0.13) * 210, y: y + sin(time * 0.4) * 12 }
  return { x, y }
}

interface Bubble {
  x: number
  y: number
  r: number
  left: number
}

/** What the picture has to know. */
export interface Scene {
  sub: Sub
  look: Look
  time: number
  seconds: number
  lamp: boolean
  grips: boolean
  found: readonly number[]
  night: number
}

/** Draws the world below the lake, a pixel for each unit. */
export class Picture {
  readonly canvas: Canvas
  private readonly g: CanvasRenderingContext2D
  private readonly shade: Canvas
  private readonly s: CanvasRenderingContext2D
  /** How dark each square of the view is, one pixel for each. */
  private dim!: Canvas
  private readonly rock: Rock
  private readonly scene: ReturnType<typeof scenery>
  private readonly water: Canvas
  private readonly behind: CanvasPattern
  private readonly ray: Canvas
  private readonly winter: boolean
  private readonly bubbles: Bubble[] = []
  private readonly veils = SECRETS.map(() => 1)
  private signs = 0
  private puff = 0
  view: View = { x: 0, y: 0, w: 1, h: 1 }

  constructor(winter: boolean) {
    this.winter = winter
    ;[this.canvas, this.g] = raw(1, 1)
    ;[this.shade, this.s] = raw(1, 1)
    this.rock = new Rock(winter)
    this.scene = scenery(winter)
    this.water = waterTile()
    this.behind = this.g.createPattern(farRock(), 'repeat')!
    this.ray = sunRay()
  }

  resize(w: number, h: number) {
    Object.assign(this.canvas, { width: w, height: h })
    Object.assign(this.shade, { width: w, height: h })
    ;[this.dim] = raw(Math.ceil(w / CELL) + 2, Math.ceil(h / CELL) + 2)
    this.view = { ...this.view, w, h }
  }

  /** How much a secret chamber still looks like solid rock, from 1 to 0. */
  veil = (n: number) => this.veils[n]

  /** Paints what will be seen from here, so that the first picture is whole. */
  prepare(budget: number) {
    this.rock.prepare(this.view, budget)
  }

  private put({ c, x, y }: Drawn, at: { x: number; y: number }) {
    const { view } = this,
      left = round(at.x) - x - view.x,
      top = round(at.y) - y - view.y
    if (
      left > view.w ||
      top > view.h ||
      left + c.width < 0 ||
      top + c.height < 0
    )
      return
    this.g.drawImage(c, left, top)
  }

  /** The same, looking to the left if `left`; (x, y) is its middle. */
  private swim(c: Canvas, x: number, y: number, left: boolean) {
    const { view, g } = this,
      u = round(x - c.width / 2) - view.x,
      v = round(y - c.height / 2) - view.y
    if (u > view.w || v > view.h || u + c.width < 0 || v + c.height < 0) return
    if (left) {
      g.setTransform(-1, 0, 0, 1, u + c.width, v)
      g.drawImage(c, 0, 0)
      g.setTransform(1, 0, 0, 1, 0, 0)
    } else g.drawImage(c, u, v)
  }

  draw(scene: Scene) {
    const { g, view } = this,
      { sub, time, seconds, found } = scene,
      inside = secretAt(sub.x, sub.y)
    SECRETS.forEach((_, n) => {
      const to = n === inside ? 0 : 1
      this.veils[n] +=
        Math.sign(to - this.veils[n]) *
        min(abs(to - this.veils[n]), seconds * 2.2)
    })
    this.signs = max(
      0,
      min(1, this.signs + (scene.lamp ? -seconds * 3 : seconds * 1.2)),
    )
    g.globalAlpha = 1
    this.drawWater(time, scene.night)
    for (const { x, y, look, gate } of this.scene.things)
      if (
        abs(x - view.x - view.w / 2) < view.w / 2 + 110 &&
        (!gate || isLocked())
      )
        this.put(look(time), { x, y })
    LOOKS.forEach((look, n) => {
      const at = findAt(n, time)
      if (n === 10 || abs(at.x - view.x - view.w / 2) > view.w / 2 + 130) return
      const it = look(time, found.includes(n))
      if (it) this.put(it, n === 2 ? { x: at.x, y: level(at, 38) } : at)
    })
    for (const one of swimming(time, sub))
      this.swim(
        once(`${one.fish}${floor(time * 5 + one.n) % 2}`, () => ({
          c: fish(one.fish, floor(time * 5 + one.n) % 2),
          x: 0,
          y: 0,
        })).c,
        one.x,
        one.y,
        one.left,
      )
    const cat = findAt(10, time)
    this.swim(
      LOOKS[10](time, false)!.c,
      cat.x,
      cat.y,
      Math.cos(time * 0.13) < 0,
    )
    const jellies = [...floating(time)].filter(
      ({ x, y }) =>
        abs(x - view.x - view.w / 2) < view.w / 2 + 60 &&
        abs(y - view.y - view.h / 2) < view.h / 2 + 60,
    )
    for (const { x, y, r, tone, shut } of jellies) {
      const c = once(`jelly${r}${tone}${shut}`, () => ({
        c: jelly(r, JELLIES[tone][0], JELLIES[tone][1], shut ? 1 : 0),
        x: 0,
        y: 0,
      })).c
      this.swim(c, x, y + r, false)
    }
    this.drawVents(time)
    this.rock.draw(g, view, this.veil)
    this.drawDark(scene, jellies)
    // Its own lamps light it up, so it never lies in the dark.
    this.drawSub(scene)
    this.drawSigns(time)
    this.drawSparkles(time, found)
    this.drawBubbles(scene)
    this.drawSurface(time, scene.night)
  }

  private drawWater(time: number, night: number) {
    const { g, view } = this,
      { x, y, w, h } = view
    if (y < SURFACE) this.drawSky(time, night)
    const top = max(0, SURFACE - y),
      from = max(0, y - SURFACE)
    for (let u = -(x & 3); u < w; u += this.water.width)
      g.drawImage(
        this.water,
        0,
        from,
        this.water.width,
        h - top,
        u,
        top,
        this.water.width,
        h - top,
      )
    // Rocks far behind move less than those in front.
    const fx = round(x * 0.55),
      fy = round(y * 0.55)
    g.save()
    g.beginPath()
    g.rect(0, top, w, h - top)
    g.clip()
    g.translate(-fx, -fy)
    g.globalAlpha = min(1, 0.35 + max(0, y) / 900)
    g.fillStyle = this.behind
    g.fillRect(fx, fy, w, h)
    g.restore()
    if (night > 0.7) return
    for (let n = 0; n < 9; n++) {
      const at = 2760 + n * 165,
        a = (0.5 + 0.5 * sin(time * 0.45 + n * 2.1)) * 0.5 * (1 - night)
      if (at - 330 > x + w || at + 90 < x) continue
      g.globalAlpha = a * (this.winter ? 0.5 : 1)
      g.drawImage(this.ray, at - 300 - x, SURFACE - y)
    }
    g.globalAlpha = 1
  }

  private drawSky(time: number, night: number) {
    const { g, view, winter } = this,
      high = SURFACE - view.y,
      day = winter ? ['#a8c4dc', '#dce8f0'] : ['#6ab8e8', '#c4e8f4']
    for (let v = 0; v < high; v += 6) {
      const t = max(-0.5, (v + view.y + 90) / 170)
      g.fillStyle = css(
        blend(blend(day[0], day[1], t), blend('#0e1434', '#26345e', t), night),
      )
      g.fillRect(0, v, view.w, 6)
    }
    if (night > 0.5)
      for (let n = 0; n < 140; n++) {
        g.fillStyle = n % 5 ? '#c8d4f0' : '#ffffff'
        g.fillRect(
          floor(hash(n, 1, 7) * view.w),
          floor(hash(n, 2, 7) * 400) - 370 - view.y,
          1,
          1,
        )
      }
    // Trees on the far shore and on the land
    const far = round(view.x * 0.8)
    for (let u = -(far % 30) - 30; u < view.w + 30; u += 30) {
      const n = round((u + far) / 30),
        r = 15 + floor(hash(n, 3, 8) * 9)
      g.drawImage(tree(r, winter, night), u - r, SURFACE - view.y - r * 1.7 - 2)
    }
    if (winter || night > 0.7) return
    for (const [n, at] of [3330, 3360, 4010].entries())
      this.put(
        once(`duck${n % 2}`, () => duck(!(n % 2))),
        {
          x: at + sin(time * 0.1 + n) * 40,
          y: SURFACE + round(sin(time * 1.4 + n * 2)),
        },
      )
  }

  /** The surface lies in front of the submarine, as does the ice. */
  private drawSurface(time: number, night: number) {
    const { g, view, winter } = this,
      top = SURFACE - view.y
    if (top < -40 || top > view.h + 130) return
    if (!winter) {
      if (night < 0.7)
        this.put(once('angler', angler), {
          x: 3780,
          y: SURFACE + round(sin(time * 1.1)),
        })
      for (let u = 0; u < view.w; u++) {
        const x = u + view.x
        if (abs(x - 3500) > 815) continue
        const wave = round(sin(x / 17 + time * 1.6) + sin(x / 7 - time))
        g.fillStyle = night > 0.5 ? '#7f9cc8' : '#e4fbff'
        g.fillRect(u, top + wave, 1, 1)
        if ((x + floor(time * 3)) % 9 < 4) {
          g.fillStyle = night > 0.5 ? '#3f5c94' : '#9ae0ea'
          g.fillRect(u, top + wave + 2, 1, 1)
        }
      }
      return
    }
    for (let u = 0; u < view.w; u++) {
      const x = u + view.x
      if (abs(x - 3500) > 815) continue
      if (abs(x - START.x) < HOLE - hash(x >> 2, 4) * 5) {
        g.fillStyle = '#bfe8f0'
        g.fillRect(u, top + 1, 1, 1)
        continue
      }
      g.fillStyle = '#f4f9fd'
      g.fillRect(u, top - 5, 1, 2)
      g.fillStyle = (x + (x >> 3)) % 11 < 2 ? '#e0f4fc' : '#a8d4e8'
      g.fillRect(u, top - 3, 1, 6)
      g.fillStyle = '#6fa8c8'
      g.fillRect(u, top + 3, 1, 1 + floor(hash(x >> 1, 5) * 3))
    }
  }

  private drawSub({ sub, look, grips }: Scene) {
    const { g, view } = this,
      turn = floor(sub.turn) % 4,
      name = `${turn}${grips}`
    let all = crafts.get(look)
    if (!all) crafts.set(look, (all = new Map()))
    let c = all.get(name)
    if (!c) all.set(name, (c = craft(look, turn, grips)))
    const x = round(sub.x) - view.x,
      y = round(sub.y) - view.y - CRAFT.y
    if (sub.left) {
      g.setTransform(-1, 0, 0, 1, x + CRAFT.x, y)
      g.drawImage(c, 0, 0)
      g.setTransform(1, 0, 0, 1, 0, 0)
    } else g.drawImage(c, x - CRAFT.x, y)
  }

  /** Darkness, and what shines through it. */
  private drawDark(
    scene: Scene,
    jellies: { x: number; y: number; r: number; tone: number }[],
  ) {
    const { g, s, view, dim, shade } = this,
      { sub, night, lamp, time } = scene,
      d = dim.getContext('2d')!,
      u0 = floor(view.x / CELL),
      v0 = floor(view.y / CELL),
      image = d.createImageData(dim.width, dim.height),
      [r, green, b] = parts(DARKNESS)
    let k = 0
    for (let v = 0; v < dim.height; v++)
      for (let u = 0; u < dim.width; u++, k += 4) {
        const x = (u0 + u) * CELL,
          y = (v0 + v) * CELL,
          sky = skyAbove(x, y),
          deep = max(0, y - SURFACE) / METRE,
          lake = min(0.4, deep * 0.011) + night * (deep > 0 ? 0.34 : 0.1),
          a = sky * lake + (1 - sky) * 0.84
        image.data[k] = r
        image.data[k + 1] = green
        image.data[k + 2] = b
        // The land and the sky have daylight.
        image.data[k + 3] =
          (night * 0.1 + (a - night * 0.1) * max(0, min(1, (y - 64) / 90))) *
          255
      }
    d.putImageData(image, 0, 0)
    s.globalCompositeOperation = 'copy'
    s.globalAlpha = 1
    s.imageSmoothingEnabled = true
    s.drawImage(
      dim,
      u0 * CELL - view.x - CELL / 2,
      v0 * CELL - view.y - CELL / 2,
      dim.width * CELL,
      dim.height * CELL,
    )
    s.globalCompositeOperation = 'destination-out'
    const lit: { c: Canvas; x: number; y: number; a: number; tint: number }[] =
      []
    const shine = (
      x: number,
      y: number,
      radius: number,
      colour: string,
      a = 1,
      tint = 0.22,
    ) => {
      const left = round(x) - radius - view.x,
        top = round(y) - radius - view.y
      if (
        left > view.w ||
        top > view.h ||
        left + radius * 2 < 0 ||
        top + radius * 2 < 0
      )
        return
      lit.push({ c: glow(radius, colour), x: left, y: top, a, tint })
    }
    for (const one of this.scene.glows) {
      const seen = one.secret < 0 ? 1 : 1 - this.veils[one.secret]
      if (seen > 0)
        shine(
          one.x,
          one.y,
          one.r,
          one.colour,
          seen * (0.86 + 0.1 * sin(time * 2 + one.x)),
        )
    }
    for (const { x, y, r: size, tone } of jellies) {
      const n = secretAt(x, y),
        seen = n < 0 ? 1 : 1 - this.veils[n]
      if (seen > 0) shine(x, y, size * 4, JELLIES[tone][1], seen * 0.9, 0.3)
    }
    const queen = findAt(9, time)
    shine(queen.x, queen.y - 20, 150, '#e684d8', 0.95)
    // Light falls out of the windows of the submarine.
    shine(sub.x, sub.y, 92, '#ffdf9a', 0.72, lamp ? 0.06 : 0.1)
    for (const { c, x, y, a } of lit) {
      s.globalAlpha = a
      s.drawImage(c, x, y)
    }
    const way = sub.left ? -1 : 1,
      tilt = TILTS.reduce(
        (best, t, n) =>
          abs(t - 0.06 - sub.vy / 170) < abs(TILTS[best] - 0.06 - sub.vy / 170)
            ? n
            : best,
        2,
      ),
      beam = (to: CanvasRenderingContext2D, a: number) => {
        to.globalAlpha = a
        to.setTransform(
          way,
          0,
          0,
          1,
          round(sub.x) + LAMP.x * way - view.x,
          round(sub.y) + LAMP.y - REACH - view.y,
        )
        to.drawImage(cone(tilt), 0, 0)
        to.setTransform(1, 0, 0, 1, 0, 0)
      }
    if (lamp) beam(s, 0.95)
    g.drawImage(shade, 0, 0)
    g.globalCompositeOperation = 'lighter'
    for (const { c, x, y, a, tint } of lit) {
      g.globalAlpha = a * tint
      g.drawImage(c, x, y)
    }
    if (lamp) beam(g, 0.13)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
  }

  /** Without the lamp one sees the old signs on the rock. */
  private drawSigns(time: number) {
    if (!this.signs) return
    SECRETS.forEach(({ sign: [x, y] }, n) => {
      this.g.globalAlpha =
        this.signs * this.veils[n] * (0.75 + 0.25 * sin(time * 2.5 + n))
      this.put(
        once(`sign${n % 2}`, () => sign(n % 2)),
        { x, y },
      )
    })
    this.g.globalAlpha = 1
  }

  /** What the arm can fetch glitters. */
  private drawSparkles(time: number, found: readonly number[]) {
    const { g, view } = this
    FINDS.forEach(({ small, secret }, n) => {
      if (!small || found.includes(n)) return
      const { x, y } = PLACES[n]
      if (secret && this.veils[secretAt(x, y - 20)] > 0.5) return
      for (let k = 0; k < 3; k++) {
        const t = time * 0.9 + k / 3 + n * 0.37,
          turn = floor(t),
          size = round(sin((t - turn) * Math.PI) * 3),
          u = round(x + (hash(turn, k, n) - 0.5) * 26) - view.x,
          v = round(y - 4 - hash(turn, k, n + 9) * 20) - view.y
        if (size < 1) continue
        g.fillStyle = '#ffffff'
        g.fillRect(u - size, v, size * 2 + 1, 1)
        g.fillRect(u, v - size, 1, size * 2 + 1)
      }
    })
  }

  private drawVents(time: number) {
    for (const [n, { x, y }] of VENTS.entries()) {
      if (abs(x - this.view.x - this.view.w / 2) > this.view.w / 2 + 20)
        continue
      for (let k = 0; k < 16; k++) {
        const up = ((time * 34 + k * 17 + hash(n, k) * 9) % 190) + 6,
          at = { x: x + sin(up / 14 + k * 2) * (2 + up / 24), y: y - up }
        if (room(at.x, at.y) > 2) this.ring(at.x, at.y, 1 + (k % 3))
      }
    }
  }

  private ring(x: number, y: number, r: number) {
    const { g, view } = this,
      u = round(x) - view.x,
      v = round(y) - view.y
    g.fillStyle = '#d4f4fa'
    if (r < 2) return g.fillRect(u, v, 1, 1)
    g.fillRect(u - r + 1, v - r, r * 2 - 1, 1)
    g.fillRect(u - r + 1, v + r, r * 2 - 1, 1)
    g.fillRect(u - r, v - r + 1, 1, r * 2 - 1)
    g.fillRect(u + r, v - r + 1, 1, r * 2 - 1)
    g.fillStyle = '#ffffff'
    g.fillRect(u - r + 1, v - r + 1, 1, 1)
  }

  /** Bubbles at a place, for instance when something was fetched. */
  burst(x: number, y: number, n: number) {
    for (let k = 0; k < n; k++)
      this.bubbles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 16,
        r: 1 + floor(Math.random() * 3),
        left: 1.5 + Math.random() * 2,
      })
  }

  private drawBubbles({ sub, seconds, time }: Scene) {
    const pace = Math.hypot(sub.vx, sub.vy)
    this.puff += seconds * (0.6 + pace * 0.07)
    while (this.puff > 1) {
      this.puff--
      this.bubbles.push({
        x: sub.x + (sub.left ? 62 : -62) + (Math.random() - 0.5) * 6,
        y: sub.y + (Math.random() - 0.5) * 22,
        r: 1 + floor(Math.random() * 3),
        left: 2 + Math.random() * 1.6,
      })
    }
    for (let n = this.bubbles.length - 1; n >= 0; n--) {
      const one = this.bubbles[n]
      one.left -= seconds
      one.y -= seconds * (16 + one.r * 7)
      one.x += sin(time * 5 + n) * seconds * 8
      if (one.left < 0 || one.y < SURFACE + 3 || room(one.x, one.y) < 2)
        this.bubbles.splice(n, 1)
      else this.ring(one.x, one.y, one.r)
    }
  }
}

/** The darkness is known for squares of this size. */
const CELL = 16

const crafts = new WeakMap<Look, Map<string, Canvas>>()
const css = (ink: Ink) => `rgb(${parts(ink).map(round).join()})`

/** Water from the surface down, in dithered steps. */
function waterTile() {
  const w = 256,
    h = DEEP,
    image = new ImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < 4; x++) {
      const deep = y / METRE,
        c = ramp(WATER, stepped(deep / 140, 90, x, y) * 140)
      for (let u = x; u < w; u += 4) {
        const k = (y * w + u) * 4
        image.data[k] = c[0]
        image.data[k + 1] = c[1]
        image.data[k + 2] = c[2]
        image.data[k + 3] = 255
      }
    }
  const [c, g] = raw(w, h)
  g.putImageData(image, 0, 0)
  return c
}

/** Dark shapes that repeat without a seam, for rocks far behind. */
function farRock() {
  const size = 512,
    image = new ImageData(size, size),
    wave = (Math.PI * 2) / size
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v =
        sin(x * wave * 2 + 2 * sin(y * wave)) +
        sin(y * wave * 3 + 1.7 * sin(x * wave * 2)) +
        0.5 * sin((x + y) * wave * 5) +
        0.25 * sin((x * 7 - y * 6) * wave)
      const k = (y * size + x) * 4
      image.data[k + 2] = 30
      image.data[k] = image.data[k + 1] = 10
      image.data[k + 3] = v > 0.9 ? 46 : v > 0.25 ? 24 : 0
    }
  const [c, g] = raw(size, size)
  g.putImageData(image, 0, 0)
  return c
}

/** A ray of the sun, which comes from the upper right. */
function sunRay() {
  const w = 380,
    h = 430,
    image = new ImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const along = y / h,
        middle = 330 - along * 210,
        wide = 14 + along * 34,
        off = abs(x - middle) / wide
      if (off > 1) continue
      const k = (y * w + x) * 4
      image.data[k] = 210
      image.data[k + 1] = 246
      image.data[k + 2] = 250
      image.data[k + 3] =
        stepped((1 - off ** 2) * (1 - along) ** 1.2 * 0.5, 9, x, y) * 255
    }
  const [c, g] = raw(w, h)
  g.putImageData(image, 0, 0)
  return c
}

const trees = new Map<string, Canvas>()
function tree(r: number, winter: boolean, night: number) {
  const dark = night > 0.5,
    name = `${r}${winter}${dark}`
  let c = trees.get(name)
  if (c) return c
  const w = r * 2 + 1,
    h = floor(r * 1.7) + 4,
    image = new ImageData(w, h),
    tones = (
      winter
        ? ['#eef4fa', '#c4d4e2', '#93a8bc']
        : ['#9ad45a', '#5fa63e', '#3a7a34']
    ).map((t) => parts(blend(t, '#101a3a', dark ? 0.7 : 0.12)))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x - r) / r,
        v = (y - r * 0.9) / (r * 0.9),
        n = (hash(x >> 1, y >> 1, r) - 0.5) * 0.35,
        trunk = abs(x - r) < 2 && v > 0.6
      if (Math.hypot(u, v) + n * 0.5 > 0.95 && !trunk) continue
      const t = u + v + n * 1.6,
        ink =
          trunk && v > 0.9
            ? parts('#5a3c2c')
            : tones[t < -0.4 ? 0 : t < 0.5 ? 1 : 2]
      const k = (y * w + x) * 4
      image.data[k] = ink[0]
      image.data[k + 1] = ink[1]
      image.data[k + 2] = ink[2]
      image.data[k + 3] = 255
    }
  const [made, g] = raw(w, h)
  g.putImageData(image, 0, 0)
  trees.set(name, (c = made))
  return c
}
