import { hash } from '../map/art'
import type { Lamp } from '../map/darkness'
import type { Item } from '../map/map'
import type { Walker } from '../map/player'
import type { View } from '../map/life'
import { CHIPS } from '../marks/trunk'
import { lanternAt } from '../lanterns/look'
import { AHEAD, type GearSeen, type Place } from './gear'
import { heldOf } from './held'
import { float, flyingKite, tipOf } from './look'

/** Someone on foot and what they hold. */
export interface Holder {
  man: Walker
  gear: GearSeen
  /** Where their line goes into the water, and whether a fish pulls. */
  float?: Place | null
  biting?: boolean
  /** Is the running saw in wood? */
  cutting?: boolean
  /** Children hold things lower. */
  child?: boolean
}

export type Paint = (
  x: number,
  y: number,
  w: number,
  h: number,
  colour: number,
  alpha: number,
) => void

/** Above houses and people, but below the night; the sparks are above it too. */
const IN_THE_AIR = 1.55e6

/** The part of the village that a picture shows: what is in front, but always in view. */
export function frameOf({ x, y, side }: Walker, view: View): View {
  const [u, v] = AHEAD[side],
    w = 88,
    h = 64,
    keep = (at: number, from: number, all: number, size: number) =>
      Math.max(from + 3, Math.min(from + all - size - 3, at))
  return {
    x: Math.round(keep(x + u * 58 - w / 2, view.x, view.w, w)),
    y: Math.round(keep(y - 12 + v * 52 - h / 2, view.y, view.h, h)),
    w,
    h,
  }
}

/**
 * The light of a torch: a little all around, more in front. It begins at the lens,
 * or at the chest if the torch is not to be seen. `up` is how high somebody jumps.
 */
export function torchLight(
  { x, y, side }: Walker,
  inHand: boolean,
  child = false,
  up = 0,
): Lamp[] {
  const [dx, dy] = tipOf(inHand ? 'torch' : 'chest', side, child),
    [u, v] = AHEAD[side],
    from = { x: x + dx, y: y + dy - up }
  return [
    { x, y: y - 8 - up, size: 44, strength: 0.5 },
    { ...from, size: 120, strength: 0.9, angle: Math.atan2(v, u) },
    // The lens itself is the brightest spot.
    ...(inHand ? [{ ...from, size: 9, strength: 0.9 }] : []),
  ]
}

/** The light of what somebody holds. */
export function sparklerLight(
  { x, y, side }: Walker,
  { held, on }: GearSeen,
  time: number,
  child = false,
): Lamp[] {
  const what = heldOf(held)
  if (on && what === 'pumpkins')
    return [
      {
        x: x + (side === 1 ? -10 : 10),
        y: y - 12,
        size: 62 + hash(Math.floor(time * 6), 2) * 5,
        strength: 0.9,
      },
    ]
  if (on && what === 'rocket') {
    const [dx, dy] = tipOf('fuse', side, child)
    return [{ x: x + dx, y: y + dy, size: 40, strength: 0.7 }]
  }
  if (on && what === 'lantern') {
    const [dx, dy] = tipOf('lantern', side, child)
    return [{ x: x + dx, y: y + dy - 6, size: 62, strength: 0.85 }]
  }
  if (!on || what !== 'sparkler') return []
  const [dx, dy] = tipOf('sparkler', side, child)
  return [
    {
      x: x + dx,
      y: y + dy,
      size: 74 + hash(Math.floor(time * 14), 1) * 10,
      strength: 0.95,
    },
  ]
}

/** Knows whose rocket flies: only the burning fuse of others is told. */
export class Fuses {
  private readonly lit = new Set<number>()

  /** The players whose fuse has just burned down. Call it for every frame. */
  out(players: Map<number, { gear?: GearSeen }>): number[] {
    const flying: number[] = []
    for (const id of this.lit) {
      const gear = players.get(id)?.gear,
        rocket = heldOf(gear?.held) === 'rocket'
      if (rocket && gear!.on) continue
      this.lit.delete(id)
      if (rocket) flying.push(id)
    }
    for (const [id, { gear }] of players)
      if (gear?.on && heldOf(gear.held) === 'rocket') this.lit.add(id)
    return flying
  }
}

/** What the devices do outside the hand: the kite, lines, rings and sparks. */
export class GearEffects {
  /** Where the kites are; they follow their players on a loose line. */
  private readonly kites = new Map<string, Place & { id: object }>()
  private readonly floats = new Map<string, object>()
  private readonly lanterns = new Map<string, object>()

  /** Returns the pictures to show and paints the rest: `sparks` is above the night. */
  draw(
    holders: Map<string, Holder>,
    view: View,
    time: number,
    seconds: number,
    paint: Paint,
    sparks: Paint,
  ): Item[] {
    const items: Item[] = []
    for (const [key, holder] of holders) {
      const { man, gear } = holder,
        device = gear.on ? heldOf(gear.held) : undefined
      if (device === 'kite')
        items.push(this.kite(key, holder, view, time, seconds, paint))
      else this.kites.delete(key)
      if (device === 'rod' && holder.float)
        items.push(this.line(key, holder, holder.float, time, paint))
      else this.floats.delete(key)
      if (device === 'lantern') items.push(this.lantern(key, holder, time))
      else this.lanterns.delete(key)
      if (device === 'detector') rings(man, time, paint)
      if (device === 'sparkler') spray(holder, time, sparks)
      if (device === 'rocket') fuse(holder, time, sparks)
      if (device === 'saw') chips(holder, time, paint)
    }
    for (const kept of [this.kites, this.floats, this.lanterns])
      for (const key of kept.keys()) if (!holders.has(key)) kept.delete(key)
    return items
  }

  /** The lit lantern in somebody's hand, just as it looks when it leaves. */
  private lantern(
    key: string,
    { man, gear, child }: Holder,
    time: number,
  ): Item {
    let id = this.lanterns.get(key)
    if (!id) this.lanterns.set(key, (id = {}))
    const [dx, dy] = tipOf('lantern', man.side, child),
      at = { x: man.x + dx, y: man.y + dy, size: 1 }
    return { id, ...lanternAt(gear.toy ?? 0, at, time) }
  }

  private kite(
    key: string,
    { man, child }: Holder,
    view: View,
    time: number,
    seconds: number,
    paint: Paint,
  ): Item {
    const [dx, dy] = tipOf('kite', man.side, child),
      hand = { x: man.x + dx, y: man.y + dy },
      // The wind comes from the west, as it mostly does here.
      // It stays below what is shown at the top of small screens.
      across = view.w > view.h ? 74 : Math.min(60, view.w * 0.27),
      up = Math.min(84, view.h * 0.2),
      goal = {
        x:
          man.x + across + Math.sin(time * 0.8) * 10 + Math.sin(time * 2.1) * 3,
        y: man.y - up + Math.cos(time * 0.9) * 7,
      }
    let at = this.kites.get(key)
    if (!at || Math.hypot(at.x - goal.x, at.y - goal.y) > 400)
      this.kites.set(key, (at = { ...hand, id: {} }))
    const part = Math.min(1, seconds * 1.6)
    at.x += (goal.x - at.x) * part
    at.y += (goal.y - at.y) * part
    string(hand, at, 10, paint)
    paint(at.x + 8, man.y + 4, 14, 3, 0x1e1432, 0.2)
    const c = flyingKite(Math.floor(time * 2.5))
    return {
      id: at.id,
      c,
      x: at.x - 19,
      y: at.y - 13,
      base: IN_THE_AIR + 1,
    }
  }

  private line(
    key: string,
    { man, biting, child }: Holder,
    at: Place,
    time: number,
    paint: Paint,
  ): Item {
    let id = this.floats.get(key)
    if (!id) this.floats.set(key, (id = {}))
    const [dx, dy] = tipOf('rod', man.side, child),
      dip = biting ? 2.5 + Math.sin(time * 25) : Math.sin(time * 2) * 0.4,
      c = float()
    string({ x: man.x + dx, y: man.y + dy }, { x: at.x, y: at.y - 3 }, 3, paint)
    const wide = biting ? 4 + ((time * 14) % 7) : 4 + ((time * 2) % 5)
    ring(at.x, at.y + 1, wide, 0xffffff, biting ? 0.8 : 0.4, paint)
    return {
      id,
      c,
      x: at.x - c.w / 2,
      y: at.y - 4 + dip,
      base: IN_THE_AIR + 1,
    }
  }
}

/** A line that hangs through a little. */
function string(a: Place, b: Place, sag: number, paint: Paint) {
  const n = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    paint(
      a.x + (b.x - a.x) * t,
      a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * sag,
      0.5,
      0.5,
      0xfff8ea,
      0.85,
    )
  }
}

function ring(
  x: number,
  y: number,
  r: number,
  colour: number,
  alpha: number,
  paint: Paint,
) {
  const n = Math.ceil(r * 7)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    paint(
      x + Math.cos(a) * r,
      y + Math.sin(a) * r * 0.45,
      1,
      0.5,
      colour,
      alpha,
    )
  }
}

function rings({ x, y, side }: Walker, time: number, paint: Paint) {
  const [u, v] = AHEAD[side],
    at = { x: x + (u ? u * 28 : 10), y: y - 2 + (v < 0 ? -22 : 0) }
  for (const later of [0, 0.5]) {
    const part = (time * 1.1 + later) % 1
    ring(at.x, at.y, 8 + part * 20, 0xfff096, 0.8 * (1 - part), paint)
  }
}

function spray({ man, child }: Holder, time: number, paint: Paint) {
  const { x, y, side } = man,
    [dx, dy] = tipOf('sparkler', side, child),
    at = { x: x + dx, y: y + dy },
    now = Math.floor(time * 16)
  for (let i = 0; i < 24; i++) {
    const a = hash(i, now, 1) * Math.PI * 2,
      far = 4 + hash(i, now, 2) * 10,
      n = Math.ceil(far)
    for (let k = i % 3; k < n; k++)
      paint(
        at.x + (Math.cos(a) * far * k) / n,
        at.y + (Math.sin(a) * far * k) / n,
        0.5,
        0.5,
        k > n * 0.6 ? 0xffb03a : 0xffe88a,
        0.9,
      )
    paint(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far, 1, 1, 0xfff6c8, 1)
  }
  paint(at.x - 1, at.y - 1, 2.5, 2.5, 0xffffff, 1)
}

/** A few sparks that fall from the fuse of a rocket. */
function fuse({ man, child }: Holder, time: number, paint: Paint) {
  const { x, y, side } = man,
    [dx, dy] = tipOf('fuse', side, child)
  fuseAt(x + dx, y + dy, time, paint)
}

/** The same at any place, such as in a crate. */
export function fuseAt(x: number, y: number, time: number, paint: Paint) {
  const now = Math.floor(time * 16)
  for (let i = 0; i < 12; i++) {
    const part = hash(i, now, 1),
      aside = (hash(i, now, 2) - 0.5) * 9 * part
    paint(
      x + aside,
      y + part * 9,
      1,
      1,
      part > 0.5 ? 0xffb03a : 0xfff6c8,
      1 - part * 0.5,
    )
  }
  paint(x - 0.75, y - 0.5, 2, 2, 0xffffff, 1)
}

/** The golden sparks that a fountain throws up; at the end it gets weaker. */
export function fountainAt(
  x: number,
  y: number,
  strength: number,
  time: number,
  paint: Paint,
) {
  for (let i = 0; i < 70; i++) {
    const t = time * 1.5 + hash(i, 5, 1),
      turn = Math.floor(t),
      part = t - turn,
      aside = (hash(i, turn, 2) - 0.5) * 34 * strength,
      high = (34 + hash(i, turn, 3) * 30) * strength
    paint(
      x + aside * part,
      y - high * 4 * part * (1 - part * 0.85) * 0.6,
      1,
      1,
      part < 0.3 ? 0xfff6c8 : part < 0.65 ? 0xffd23c : 0xff9a3a,
      1 - part * part,
    )
  }
  paint(x - 1, y - 1, 2.5, 2.5, 0xffffff, strength)
}

const DUST = CHIPS.map((colour) => parseInt(colour.slice(1), 16))

/** What comes out of a running saw: smoke, and sawdust while it cuts. */
function chips({ man, cutting, child }: Holder, time: number, paint: Paint) {
  const { x, y, side } = man,
    [dx, dy] = tipOf('saw', side, child),
    way = side === 1 ? 1 : -1
  for (let i = 0; i < 3; i++) {
    const part = (time * 1.4 + i / 3) % 1,
      r = 1 + part * 2
    paint(
      x + dx * 0.6 + part * 4 - r,
      y + dy - 6 - part * 13 - r,
      r * 2,
      r * 2,
      0xe8e8ee,
      0.45 * (1 - part),
    )
  }
  if (!cutting) return
  for (let i = 0; i < 26; i++) {
    const turn = time * 2.6 + hash(i, 1),
      part = turn % 1,
      far = part * (6 + hash(i, Math.floor(turn), 2) * 16),
      aside = hash(i, Math.floor(turn), 3) - 0.5
    paint(
      x + dx + (side % 3 ? way * far : aside * 2 * far),
      y + dy + 1 + part * part * 11 + aside * far * 0.4,
      i % 2 ? 1 : 1.5,
      1,
      DUST[i % DUST.length],
      1 - part * 0.4,
    )
  }
}
