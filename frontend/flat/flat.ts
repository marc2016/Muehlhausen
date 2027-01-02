// Flache Ansicht: zeichnet die Modelle des Spiels von der Seite, von vorn und von hinten,
// und setzt die Figur so darauf, wie sie zu Fuß aussieht.
import {
  type Canvas,
  type Ctx,
  disc,
  type Look,
  mix,
  mk,
  outline,
  person,
  put,
  R,
  reduced,
  rgb,
} from '../src/map/art'
import { pusher } from '../src/vehicles/barrow'
import { type Team, teamHorse } from '../src/vehicles/carriage'
import {
  HEADINGS,
  cellsOf,
  type Figure,
  MATERIALS,
  type Model,
  type Tones,
} from '../src/vehicles/model'
import { type Kind, KINDS, type KindName } from '../src/vehicles/kinds'
import { clothes } from '../src/vehicles/rider'
import { secondTones } from '../src/vehicles/companion'
import { sleighPicture } from '../src/vehicles/sleigh'
import { isGlass, isPerson, seatsOf } from '../src/vehicles/windows'
import { COATS } from '../src/vehicles/horsetrailer'
import { torso } from './torso'

/** 0 vorn, 1 links, 2 rechts, 3 hinten, wie bei den Figuren. */
export type Dir = 0 | 1 | 2 | 3
export interface Pic {
  c: Canvas
  dx: number
  dy: number
}
/** So viel der Tiefe ist zu sehen: von der Seite fast nichts, von vorn etwas Dach. */
export const DEPTH = [0.3, 0.12, 0.12, 0.3]
export const NAMES: Record<string, string> = {
  face: 'skin',
  locks: 'locks',
  hatTop: 'black',
  hatSide: 'black',
}
const dark = (c: string, t = 0.25) => mix(c, '#1c1030', t),
  light = (c: string, t = 0.3) => mix(c, '#ffffff', t)
const BLACK = '#34323c'

function helmet(
  g: Ctx,
  x: number,
  y: number,
  d: number,
  c: string,
  full: boolean,
) {
  R(g, x + 5, y - 2.5, 9, 1, c)
  R(g, x + 3.5, y - 1.5, 12, 2, c)
  R(g, x + 2.5, y + 0.5, 14, 4, c)
  R(g, x + 2.5, y + 3.5, 14, 1, dark(c))
  R(g, x + 14.5, y, 2, 4, dark(c, 0.15))
  R(g, x + 5, y - 1, 3, 0.5, light(c, 0.5))
  R(g, x + 4, y - 0.5, 1.5, 1, light(c, 0.5))
  if (full) {
    R(g, x + 3, y + 4.5, 13, 8, c)
    R(g, x + 3, y + 10, 13, 1, dark(c))
    R(g, x + 14, y + 4.5, 2, 8, dark(c, 0.15))
    if (d === 0) {
      R(g, x + 5, y + 5.5, 9, 4, '#6db3d0')
      R(g, x + 5, y + 5.5, 9, 1, '#c8ecf5')
    }
    if (d === 2) {
      R(g, x + 10, y + 5.5, 6.5, 4, '#6db3d0')
      R(g, x + 10, y + 5.5, 6.5, 1, '#c8ecf5')
    }
  }
  if (d === 2) {
    R(g, x + 3, y + 1.5, full ? 12 : 13, 1.5, '#fff8ea')
    if (!full) R(g, x + 9, y + 4.5, 0.5, 7.5, BLACK)
  } else {
    R(g, x + 8.5, y - 2.5, 2, full && d === 3 ? 13 : 6, '#fff8ea')
    if (!full && d === 0) {
      R(g, x + 3.5, y + 4.5, 1, 7, BLACK)
      R(g, x + 14.5, y + 4.5, 1, 7, BLACK)
    }
  }
}

/** Kopf und Rumpf, so groß wie auf der Karte. Die Hüfte ist an der Unterkante. */
export function bust(
  look: Look,
  d: Dir,
  head: 'bare' | 'helmet' | 'visor',
  colour: string,
): Canvas {
  const side = d === 1 || d === 2,
    [c, g] = mk(18, 37)
  put(g, torso(look, side ? 2 : d), 0, 6)
  if (head !== 'bare') helmet(g, 0, 6, side ? 2 : d, colour, head === 'visor')
  const small = reduced(c, side, 6),
    [o, h] = mk(small.w, 23)
  put(h, small, 0, 0)
  if (d !== 1) return o
  const [m, k] = mk(o.w, o.h)
  k.scale(-1, 1)
  put(k, o, -o.w, 0)
  return m
}
export const headOf = (f: Figure) =>
  !f.face ? 'visor' : f.model.height > 18 ? 'hat' : 'helmet'

/** Ein Modell aus einer der vier Richtungen. Ohne Umriss, damit sich Teile zusammensetzen lassen. */
function view(
  model: Model,
  d: Dir,
  tones: Record<string, Tones>,
  look: Look | undefined,
  bare: boolean,
): Pic {
  const { cells, names } = cellsOf(model),
    nx = model.length * 2 + 2,
    ny = model.width * 2 + 2,
    nz = Math.ceil(model.height * 2),
    side = d === 1 || d === 2,
    W = side ? nx : ny,
    N = side ? ny : nx,
    D = DEPTH[d],
    people = [model.figure].filter((f) => !!f) as Figure[],
    room = people.length ? 24 : 0,
    H = Math.ceil(nz + N * D) + room,
    [c, g] = mk(Math.ceil(W / 2), Math.ceil(H / 2)),
    w = c.width,
    h = c.height,
    id = g.createImageData(w, h),
    hit = new Int32Array(w * h).fill(-1),
    far = new Int16Array(w * h).fill(9999),
    top = new Uint8Array(w * h),
    toned = names.map((n) =>
      (
        tones[n] ??
        tones[NAMES[n]] ??
        MATERIALS[NAMES[n] ?? n] ??
        MATERIALS.black
      ).map(rgb),
    )
  const cell = (a: number, e: number, k: number) => {
    if (a < 0 || e < 0 || a >= W || e >= N || k < 0 || k >= nz) return 0
    const [u, v] =
      d === 2
        ? [a, ny - 1 - e]
        : d === 1
          ? [nx - 1 - a, e]
          : d === 0
            ? [nx - 1 - e, ny - 1 - a]
            : [e, a]
    return cells[(k * ny + v) * nx + u]
  }
  const set = (o: number, col: ArrayLike<number>) => {
    id.data.set(col, o * 4)
    id.data[o * 4 + 3] = 255
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < W; i++) {
      const q = h - 1 - j,
        o = j * w + i
      for (let e = Math.max(0, Math.floor((q - nz) / D)); e < N; e++) {
        const k = Math.floor(q - e * D)
        if (k < 0) break
        const n = cell(i, e, k)
        if (!n) continue
        hit[o] = n
        far[o] = e
        top[o] = cell(i, e - 1, k) ? 1 : cell(i, e, k + 1) ? 0 : 2
        break
      }
    }
  for (let o = 0; o < hit.length; o++) {
    if (hit[o] < 0) continue
    const name = names[hit[o]],
      glass =
        isGlass(name) ||
        (isPerson(name) && !people.length && seats().length > 0)
    let t = top[o] && !glass ? 0 : 1
    // Was unter einem Überstand oder weit hinten liegt, ist im Schatten.
    if (!t && top[o] === 2 && far[o] > far[o - w] + 5) t = 1
    if (t)
      for (const up of [1, 2, 3, 4])
        if (o - up * w >= 0 && far[o - up * w] < far[o] - 4) t = 2
    set(
      o,
      glass
        ? rgb(name === 'glint' ? MATERIALS.glass[0] : MATERIALS.glass[1])
        : toned[hit[o]][t],
    )
  }
  const seen = new Uint8Array(w * h)
  function seats() {
    return (cache ??=
      bare || people.length ? [] : seatsOf({ nx, ny, cells, names }))
  }
  var cache: ReturnType<typeof seatsOf> | undefined
  const paintOver = (
    b: Canvas,
    x: number,
    y: number,
    may: (o: number) => boolean,
  ) => {
    const o2 = outline(b, '#3a2118'),
      src = o2.getContext('2d')!.getImageData(0, 0, o2.width, o2.height)
    for (let j = 0; j < o2.height; j++)
      for (let i = 0; i < o2.width; i++) {
        const X = x - 2 + i,
          Y = y - 2 + j,
          s = (j * o2.width + i) * 4
        if (src.data[s + 3] < 200 || X < 0 || Y < 0 || X >= w || Y >= h)
          continue
        const o = Y * w + X
        if (may(o)) set(o, src.data.subarray(s, s + 3))
      }
  }
  const col = (u: number, v: number) =>
    d === 2 ? u : d === 1 ? nx - u : d === 0 ? ny - v : v
  if (look)
    for (const s of seats()) {
      if (s.second) continue
      const mid = Math.round(col(nx / 2 + s.x, ny / 2 + s.y)),
        pane = (o: number) =>
          hit[o] >= 0 && (isGlass(names[hit[o]]) || isPerson(names[hit[o]]))
      // Das Fenster, in dem die Figur sitzt: Zeilen mit Glas in ihrer Spalte, von oben
      let best: [number, number] | undefined,
        run = 0
      for (let j = 0; j <= h; j++) {
        const on = j < h && [-4, -2, 0, 2, 4].some((a) => pane(j * w + mid + a))
        if (on) run++
        else {
          if (run > 5 && (!best || run > best[1] - best[0])) best = [j - run, j]
          run = 0
        }
      }
      if (!best || (d === 3 && nx / 2 + s.x > 70)) continue
      const b = bust(
          look,
          d,
          s.helmet ? 'helmet' : 'bare',
          tones.paint?.[1] ?? '#fff',
        ),
        tall = best[1] - best[0],
        y = Math.round(
          tall > 30
            ? best[1] - Math.min(38, tall - 2) - 10
            : best[0] + tall / 2 - 24,
        ),
        back = d === 2 ? -3 : d === 1 ? 3 : 0
      paintOver(
        b,
        mid + back - b.width / 2,
        y,
        (o) => pane(o) && Math.abs((o % w) - mid) < 15 && !!(seen[o] = 1),
      )
    }
  // Glanz auf den Scheiben
  for (let o = 0; o < hit.length; o++)
    if (hit[o] >= 0 && !seen[o] && isGlass(names[hit[o]])) {
      const i = o % w,
        j = Math.floor(o / w)
      if ((i + j) % 29 < 2 && side) set(o, [232, 248, 252])
    }
  if (look)
    for (const f of people) {
      const u = nx / 2 + f.x,
        v = ny / 2 + (f.y ?? 0),
        e = d === 2 ? ny - v : d === 1 ? v : d === 0 ? nx - u : u,
        kind = headOf(f)
      const b = bust(
        look,
        d,
        model.figure && kind !== 'hat' && !bareHead.has(model)
          ? (kind as 'helmet' | 'visor')
          : 'bare',
        tones.paint?.[1] ?? '#d2432f',
      )
      paintOver(
        b,
        Math.round(col(u, v) - b.width / 2 + (side ? (d === 2 ? 0 : 0) : 0)),
        Math.round(h - f.z - e * D - b.height + 1),
        (o) => far[o] > e - 7,
      )
    }
  g.putImageData(id, 0, 0)
  return { c, dx: W / 4, dy: (h - (N * D) / 2) / 2 }
}
/** In offenen Autos und Kutschen trägt niemand einen Helm. */
export const bareHead = new WeakSet<Model>()
for (const n of [
  'cabrio',
  'landau',
  'prairie',
  'gig',
  'forklift',
  'heavyForklift',
  'sled',
] as KindName[])
  for (const m of (KINDS[n] as Kind).driven) bareHead.add(m)

export const bordered = ({ c, dx, dy }: Pic): Pic => ({
  c: outline(c, '#241a24'),
  dx: dx + 1,
  dy: dy + 1,
})
/** Mehrere Bilder in einem; jedes mit seiner Stelle vom Mittelpunkt aus. */
export function join(parts: [Pic, number, number][]): Pic {
  let l = 0,
    t = 0,
    r = 0,
    b = 0
  for (const [p, x, y] of parts) {
    l = Math.max(l, p.dx - x)
    t = Math.max(t, p.dy - y)
    r = Math.max(r, x - p.dx + p.c.w)
    b = Math.max(b, y - p.dy + p.c.h)
  }
  l = Math.ceil(l)
  t = Math.ceil(t)
  const [c, g] = mk(l + Math.ceil(r), t + Math.ceil(b))
  for (const [p, x, y] of parts)
    put(
      g,
      p.c,
      Math.round((l + x - p.dx) * 2) / 2,
      Math.round((t + y - p.dy) * 2) / 2,
    )
  return { c, dx: l, dy: t }
}
const WAY: [number, number][] = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
]

function team(
  name: KindName,
  t: Team,
  model: Model,
  d: Dir,
  f: number,
  tones: Record<string, Tones>,
  look?: Look,
  colour = 0,
): Pic {
  const [wx, wy] = WAY[d],
    D = DEPTH[d],
    at = (along: number, across: number): [number, number] => [
      wx * along - wy * across - (wx ? across * wx * 0.6 : 0),
      wy * along * D + wx * across * 0.35 * wx,
    ]
  const wagon: [Pic, number, number] = [
      bordered(view(model, d, tones, look, false)),
      ...at(t.body, 0),
    ],
    pole: [Pic, number, number] = [
      bordered(view(t.pole.model, d, tones, undefined, true)),
      ...at(t.pole.at, 0),
    ],
    horses = t.horses
      .map(([a, b], i): [Pic, number, number] => [
        bordered(
          view(
            teamHorse(t.coats[colour % t.coats.length][i], f),
            d,
            tones,
            undefined,
            true,
          ),
        ),
        ...at(a, b),
      ])
      .sort((a, b) => a[2] - b[2])
  void name
  return join(
    d === 3
      ? [...horses, pole, wagon]
      : d === 0
        ? [wagon, pole, ...horses]
        : [
            horses.length > 1 ? horses[0] : pole,
            horses.length > 1 ? pole : horses[0],
            wagon,
            ...horses.slice(1),
          ],
  )
}
export function rotor(d: Dir, f: number): Pic {
  const long = [40, 30, 22, 30][f % 4],
    [c, g] = mk(84, 4)
  R(g, 42 - long, 1, long * 2, 1.5, '#3a3844')
  R(g, 42 - long, 1, 4, 1.5, '#f0bc30')
  R(g, 38 + long, 1, 4, 1.5, '#f0bc30')
  R(g, 40, 0.5, 4, 3, BLACK)
  void d
  return { c, dx: 42, dy: 2 }
}
export interface Pose {
  kind: KindName
  d: Dir
  f: number
  driven: boolean
  colour?: number
  jump?: boolean
  blue?: number
}
export const frames = (kind: KindName) => {
  const k = KINDS[kind] as Kind
  return k.team
    ? 5
    : k.pushed || k.walked || k.flies
      ? 4
      : Math.max(k.driven.length, kind === 'iceskates' ? 4 : 1)
}
const cache = new Map<string, Pic>()
export function flat(
  { kind, d, f, driven, colour = 0, jump = false, blue = -1 }: Pose,
  look: Look,
): Pic {
  const key = [kind, d, f, driven, colour, jump, blue].join()
  let p = cache.get(key)
  if (p) return p
  const k = KINDS[kind] as Kind,
    own = clothes(look).tones,
    tones = {
      ...COATS,
      ...k.colours[colour % k.colours.length],
      ...(driven ? { ...own, ...secondTones(own) } : {}),
      ...(k.blue && (k.blue[blue] ?? k.blue[2])),
    },
    who = driven ? look : undefined,
    pics = jump && k.jump ? k.jump : driven ? k.driven : [k.empty],
    model = pics[f % pics.length]
  if (k.drawn) {
    const q = sleighPicture(
      [d === 1 ? -1 : 1, driven ? f % 4 : 4, d === 0 ? -1 : 0],
      who ?? null,
    )
    p = { c: q.canvas, dx: q.dx, dy: q.dy }
  } else if (kind === 'iceskates' && driven) {
    const c = person(look, d, jump ? 1 : f % 4)
    p = { c, dx: c.w / 2, dy: c.h - 1 }
  } else if (k.team)
    p = team(kind, k.team, model, d, driven ? f : 0, tones, who, colour)
  else {
    p = bordered(
      view(k.pushed || k.walked ? k.empty : model, d, tones, who, !driven),
    )
    if (k.flies)
      p = join([
        [p, 0, 0],
        [
          rotor(d, driven ? f : 0),
          d === 1 ? -4 : d === 2 ? 4 : 0,
          -29.5 - (d % 3 ? 1.5 : 7),
        ],
      ])
    if (driven && (k.pushed || k.walked)) {
      if (d % 3) {
        const q = pusher(look, d === 2 ? 0 : HEADINGS / 2, f, k.walked),
          a = (x: typeof q.figure): Pic => ({ c: x.canvas, dx: x.dx, dy: x.dy })
        p = join([
          [a(q.figure), q.x, q.y],
          [p, 0, 0],
          [a(q.arms), q.x, q.y],
        ])
      } else {
        const b = person(look, d, f),
          q: [Pic, number, number] = [
            { c: b, dx: b.w / 2, dy: b.h - 1 },
            0,
            d ? 7 : -5,
          ]
        p = join(d ? [[p, 0, 0], q] : [q, [p, 0, 0]])
      }
    }
  }
  cache.set(key, p)
  return p
}
export function shade(g: Ctx, x: number, y: number, rx: number, ry = 2.5) {
  disc(g, x, y, rx, ry, 'rgba(26,32,64,.25)')
}
