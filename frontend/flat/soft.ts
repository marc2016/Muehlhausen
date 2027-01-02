// Flach, aber mit Zwischenschritten: dieselben flachen Farben und Figuren wie in flat.ts,
// nur dreht sich das Fahrzeug in 32 Richtungen. Von oben ist weiter fast nichts zu sehen.
import {
  type Canvas,
  type Look,
  mk,
  outline,
  person,
  rgb,
} from '../src/map/art'
import { pusher } from '../src/vehicles/barrow'
import { teamHorse } from '../src/vehicles/carriage'
import { secondTones } from '../src/vehicles/companion'
import { COATS } from '../src/vehicles/horsetrailer'
import { type Kind, KINDS } from '../src/vehicles/kinds'
import {
  cellsOf,
  HEADINGS,
  MATERIALS,
  type Model,
  type Tones,
} from '../src/vehicles/model'
import { clothes } from '../src/vehicles/rider'
import { isGlass, isPerson, seatsOf, windowOf } from '../src/vehicles/windows'
import {
  bareHead,
  bordered,
  bust,
  type Dir,
  flat,
  headOf,
  join,
  NAMES,
  type Pic,
  type Pose,
  rotor,
} from './flat'

/** So viel der Tiefe ist zu sehen: von der Seite fast nichts, von vorn etwas Dach. */
const depth = (s: number) => 0.12 + 0.18 * Math.abs(s)
/** So viel näher rückt zusammen, was in der Tiefe hintereinander liegt. */
export const NEAR = 0.3

/** Kopf und Rumpf; schräg von vorn rückt das Gesicht zur Seite. */
function turned(
  look: Look,
  c: number,
  s: number,
  head: 'bare' | 'helmet' | 'visor',
  colour: string,
): Canvas {
  const a = Math.abs(c),
    d: Dir = a > 0.9 ? (c > 0 ? 2 : 1) : s > 0 ? 0 : 3,
    b = bust(look, d, head, colour)
  if (d !== 0 || a < 0.3) return b
  // Nur das Gesicht rückt, die Haare und der Umriss bleiben.
  const [o, g] = mk(b.w, b.h),
    by = Math.round(c * 4),
    top = 21,
    tall = 11,
    left = 7,
    wide = b.width - 2 * left
  g.drawImage(b, 0, 0, b.w, b.h)
  const from = b.getContext('2d')!.getImageData(left, top, wide, tall),
    to = g.getImageData(left, top, wide, tall)
  for (let j = 0; j < tall; j++)
    for (let i = 0; i < wide; i++) {
      const u = Math.max(0, Math.min(wide - 1, i - by)),
        k = (j * wide + u) * 4
      to.data.set(from.data.subarray(k, k + 4), (j * wide + i) * 4)
    }
  g.putImageData(to, left, top)
  return o
}

function view(
  model: Model,
  heading: number,
  tones: Record<string, Tones>,
  look: Look | undefined,
  bare: boolean,
): Pic {
  const { cells, names } = cellsOf(model),
    nx = model.length * 2 + 2,
    ny = model.width * 2 + 2,
    nz = Math.ceil(model.height * 2),
    angle = (heading / HEADINGS) * Math.PI * 2,
    // Gerade Richtungen ganz genau, sonst entstehen Stufen
    c = heading % 16 === 8 ? 0 : Math.cos(angle),
    s = heading % 16 ? Math.sin(angle) : 0,
    D = depth(s),
    halfW = Math.ceil((Math.abs(c) * nx + Math.abs(s) * ny) / 2) + 1,
    halfN = Math.ceil((Math.abs(s) * nx + Math.abs(c) * ny) / 2) + 1,
    people = model.figure ? [model.figure] : [],
    w = halfW * 2,
    h = 2 * Math.ceil((nz + 2 * halfN * D + (people.length ? 24 : 0)) / 2),
    [canvas, g] = mk(w / 2, h / 2),
    id = g.createImageData(w, h),
    hit = new Int32Array(w * h).fill(-1),
    far = new Int16Array(w * h).fill(9999),
    face = new Uint8Array(w * h),
    glassy = names.map((n) => isGlass(n)),
    person = names.map((n) => isPerson(n)),
    toned = names.map((n) =>
      (
        tones[n] ??
        tones[NAMES[n]] ??
        MATERIALS[NAMES[n] ?? n] ??
        MATERIALS.black
      ).map(rgb),
    ),
    // Die abgewandte Seite ist nur ein wenig dunkler, sonst wirkt es wieder räumlich.
    dim = toned.map(([, a, b]) => a.map((x, i) => (x + b[i]) / 2)),
    layer = nx * ny
  const set = (o: number, colour: ArrayLike<number>) => {
    id.data.set(colour, o * 4)
    id.data[o * 4 + 3] = 255
  }
  const at = (u: number, v: number, k: number) =>
    u >= 0 && v >= 0 && k >= 0 && u < nx && v < ny && k < nz
      ? cells[k * layer + v * nx + u]
      : 0
  // Die Seite, aus der man ein Fahrzeug länger sieht, ist hell, die andere im Schatten.
  const nose = Math.abs(s) > Math.abs(c)
  for (let i = 0; i < w; i++) {
    const X = i + 0.5 - halfW
    // Nur so weit, wie der Blick in dieser Spalte durch das Modell geht
    let near = halfN,
      back = -halfN
    for (const [way, off, half] of [
      [s, X * c, nx / 2],
      [c, -X * s, ny / 2],
    ]) {
      if (Math.abs(way) < 1e-6) {
        if (Math.abs(off) >= half) near = -Infinity
        continue
      }
      const a = (half - off) / way,
        b = (-half - off) / way
      near = Math.min(near, Math.max(a, b))
      back = Math.max(back, Math.min(a, b))
    }
    if (near < back) continue
    const from = Math.max(0, Math.floor(halfN - near - 1)),
      to = Math.min(2 * halfN, Math.ceil(halfN - back + 1))
    for (let j = 0; j < h; j++) {
      const q = h - 1 - j,
        o = j * w + i
      for (let e = Math.max(from, Math.floor((q - nz) / D)); e < to; e++) {
        const k = Math.floor(q - e * D)
        if (k < 0) break
        if (k >= nz) continue
        const Y = halfN - e - 0.5,
          u = Math.floor(X * c + Y * s + nx / 2),
          v = Math.floor(Y * c - X * s + ny / 2)
        if (u < 0 || v < 0 || u >= nx || v >= ny) continue
        const n = cells[k * layer + v * nx + u]
        if (!n) continue
        hit[o] = k * layer + v * nx + u
        far[o] = e
        // Von oben getroffen (1), an der Seite (2) oder vorn und hinten (3)?
        const su = s > 0 ? 1 : -1,
          sv = c > 0 ? 1 : -1,
          openU = Math.abs(s) > 0.05 && !at(u + su, v, k),
          openV = Math.abs(c) > 0.05 && !at(u, v + sv, k)
        face[o] =
          !openU && !openV ? 1 : openU && openV ? (nose ? 3 : 2) : openU ? 3 : 2
        break
      }
    }
  }
  const seats = bare || people.length ? [] : seatsOf({ nx, ny, cells, names }),
    pane = (o: number) =>
      hit[o] >= 0 && (glassy[cells[hit[o]]] || person[cells[hit[o]]]),
    diagonal = Math.abs(c) > 0.25 && Math.abs(s) > 0.25
  for (let o = 0; o < hit.length; o++) {
    if (hit[o] < 0) continue
    const n = cells[hit[o]],
      glass = glassy[n] || (person[n] && seats.length > 0),
      lit = (face[o] === 3) === nose
    let t = face[o] === 1 ? 0 : 1
    // Die Kante oben bekommt Licht.
    if (t && o >= w && (hit[o - w] < 0 || far[o - w] > far[o] + 5)) t = 0
    if (!t && o >= w && far[o] > far[o - w] + 5) t = 1
    if (t) {
      for (const up of [1, 2, 3, 4])
        if (o - up * w >= 0 && far[o - up * w] < far[o] - 4) t = 2
      if (diagonal && !lit && t === 1) t = 3
    }
    set(
      o,
      glass
        ? rgb(
            names[n] === 'glint'
              ? MATERIALS.glass[0]
              : MATERIALS.glass[diagonal && !lit ? 2 : 1],
          )
        : t === 3
          ? dim[n]
          : toned[n][t],
    )
  }
  const seen = new Uint8Array(w * h)
  const over = (
    b: Canvas,
    x: number,
    y: number,
    may: (o: number) => boolean,
  ) => {
    const o2 = outline(b, '#3a2118'),
      { data } = o2.getContext('2d')!.getImageData(0, 0, o2.width, o2.height)
    for (let j = 0; j < o2.height; j++)
      for (let i = 0; i < o2.width; i++) {
        const X = Math.round(x) - 2 + i,
          Y = Math.round(y) - 2 + j,
          k = (j * o2.width + i) * 4
        if (data[k + 3] < 200 || X < 0 || Y < 0 || X >= w || Y >= h) continue
        const o = Y * w + X
        if (may(o)) set(o, data.subarray(k, k + 3))
      }
  }
  const paint = tones.paint?.[1] ?? '#d2432f'
  if (look)
    for (const one of seats) {
      if (one.second) continue
      const found = windowOf({ nx, ny, cells, names }, one, hit, w, c, s)
      if (!found) continue
      const mid = Math.round(found[0]),
        row = Math.round(found[1])
      // Wie hoch ist das Fenster dort?
      let a = row,
        z = row
      const on = (j: number) =>
        j >= 0 && j < h && [-4, -2, 0, 2, 4].some((x) => pane(j * w + mid + x))
      while (on(a - 1)) a--
      while (on(z)) z++
      const tall = z - a,
        b = turned(look, c, s, one.helmet ? 'helmet' : 'bare', paint),
        y = tall > 30 ? z - Math.min(38, tall - 2) - 10 : a + tall / 2 - 24
      over(
        b,
        mid - b.width / 2,
        y,
        (o) => pane(o) && Math.abs((o % w) - mid) < 15 && !!(seen[o] = 1),
      )
    }
  for (let o = 0; o < hit.length; o++)
    if (
      hit[o] >= 0 &&
      !seen[o] &&
      glassy[cells[hit[o]]] &&
      !nose &&
      ((o % w) + Math.floor(o / w)) % 29 < 2
    )
      set(o, [232, 248, 252])
  if (look)
    for (const f of people) {
      const fy = f.y ?? 0,
        e = halfN - (f.x * s + fy * c),
        kind = headOf(f),
        b = turned(
          look,
          c,
          s,
          kind === 'hat' || bareHead.has(model) ? 'bare' : kind,
          paint,
        )
      over(
        b,
        halfW + f.x * c - fy * s - b.width / 2,
        h - f.z - e * D - b.height + 1,
        (o) => far[o] > e - 7,
      )
    }
  g.putImageData(id, 0, 0)
  return { c: canvas, dx: w / 4, dy: (h - halfN * D) / 2 }
}

const cache = new Map<string, Pic>()
export interface Soft extends Omit<Pose, 'd'> {
  heading: number
}
const keyOf = (p: Soft) =>
  [p.kind, p.heading, p.f, p.driven, p.colour, p.jump, p.blue].join()
export const drawn = (p: Soft) => cache.has(keyOf(p))
export function soft(p: Soft, look: Look): Pic {
  const key = keyOf(p),
    { kind, heading, f, driven, colour = 0, jump = false, blue = -1 } = p
  let q = cache.get(key)
  if (q) return q
  const k = KINDS[kind] as Kind,
    own = clothes(look).tones,
    tones = {
      ...COATS,
      ...k.colours[colour % k.colours.length],
      ...(driven ? { ...own, ...secondTones(own) } : {}),
      ...(k.blue && (k.blue[blue] ?? k.blue[2])),
    },
    angle = (heading / HEADINGS) * Math.PI * 2,
    c = Math.cos(angle),
    s = Math.sin(angle),
    d: Dir = Math.abs(c) > Math.abs(s) - 0.01 ? (c > 0 ? 2 : 1) : s > 0 ? 0 : 3,
    who = driven ? look : undefined,
    list = jump && k.jump ? k.jump : driven ? k.driven : [k.empty],
    model = list[f % list.length]
  if (kind === 'iceskates' && driven)
    q = flat({ kind, d, f, driven, jump }, look)
  else if (k.team) {
    const t = k.team,
      at = (along: number, across: number): [number, number] => [
        along * c - across * s - across * Math.abs(c) * 0.6,
        (along * s + across * c) * NEAR,
      ],
      part = (m: Model, a: number, b: number, rider?: Look) =>
        [bordered(view(m, heading, tones, rider, !rider)), ...at(a, b)] as [
          Pic,
          number,
          number,
        ]
    q = join(
      [
        part(t.pole.model, t.pole.at, 0),
        part(model, t.body, 0, who),
        ...t.horses.map(([a, b], i) =>
          part(
            teamHorse(t.coats[colour % t.coats.length][i], driven ? f : 0),
            a,
            b,
          ),
        ),
      ].sort((a, b) => a[2] - b[2]),
    )
  } else {
    const walked = k.pushed || k.walked
    q = bordered(view(walked ? k.empty : model, heading, tones, who, !driven))
    if (k.flies)
      q = join([
        [q, 0, 0],
        [rotor(d, driven ? f : 0), 4 * c, -29.5 - 1.5 - 5.5 * Math.abs(s)],
      ])
    if (driven && walked) {
      if (Math.abs(s) < 0.1) {
        const r = pusher(look, heading, f, k.walked),
          a = (x: typeof r.figure): Pic => ({
            c: x.canvas,
            dx: x.dx,
            dy: x.dy,
          })
        q = join([
          [a(r.figure), r.x, r.y],
          [q, 0, 0],
          [a(r.arms), r.x, r.y],
        ])
      } else {
        const b = person(look, d, f),
          man: [Pic, number, number] = [
            { c: b, dx: b.w / 2, dy: b.h - 1 },
            -17 * c,
            s > 0 ? -5 * s : -7 * s,
          ]
        q = join(s < 0 ? [[q, 0, 0], man] : [man, [q, 0, 0]])
      }
    }
  }
  cache.set(key, q)
  return q
}
