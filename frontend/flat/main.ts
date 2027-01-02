import {
  bush,
  type Canvas,
  type Ctx,
  hash,
  mk,
  noise,
  P,
  person,
  put,
  R,
  tree,
} from '../src/map/art'
import {
  distance,
  type Drive,
  drive,
  follow,
  type Ground,
  type Motion,
  place,
} from '../src/vehicles/drive'
import { fly } from '../src/vehicles/helicopter'
import { type Kind, KINDS, type KindName } from '../src/vehicles/kinds'
import { headingOf, prepare } from '../src/vehicles/model'
import { type Dir, flat, frames, type Pic, shade } from './flat'
import { drawn, NEAR, soft, type Soft } from './soft'
import { type Part, today, type Want } from './heute'

const ROWS: [string, Partial<Record<KindName, string>>][] = [
  [
    'Auf kleinen Rädern',
    {
      bicycle: 'Fahrrad',
      skateboard: 'Skateboard',
      skates: 'Inliner',
      iceskates: 'Schlittschuhe',
      sled: 'Holzschlitten',
      kart: 'Go-Kart',
      scooter: 'Pizzaroller',
      postBike: 'Postrad',
      barrow: 'Schubkarre',
      palletJack: 'Hubwagen',
    },
  ],
  [
    'Autos',
    {
      car: 'Auto',
      tiny: 'Kleinwagen',
      estate: 'Kombi',
      saloon: 'Limousine',
      cabrio: 'Cabrio',
      sport: 'Sportwagen',
      classic: 'Oldtimer',
      offroader: 'Geländewagen',
      pickup: 'Pick-up',
      van: 'Transporter',
      taxi: 'Taxi',
      taxiVan: 'Großraumtaxi',
      parcelVan: 'DHL-Wagen',
    },
  ],
  [
    'Wohnmobile',
    {
      camper: 'Campingbus',
      alcove: 'Alkoven',
      sleek: 'Teilintegriertes',
      liner: 'Großes Wohnmobil',
    },
  ],
  [
    'Einsatz und Dienst',
    {
      police: 'Streifenwagen',
      policeVan: 'Polizeibus',
      doctor: 'Notarztwagen',
      ambulance: 'Krankenwagen',
      fire: 'Feuerwehr',
      tow: 'Abschleppwagen',
      gritter: 'Räumfahrzeug',
      smallGritter: 'Kleiner Räumer',
      sweeper: 'Kehrmaschine',
    },
  ],
  [
    'Bus und Lkw',
    {
      bus: 'Linienbus',
      lorry: 'Koffer-Lkw',
      dumper: 'Kipplaster',
      unit: 'Zugmaschine',
      curtain: 'Planenauflieger',
      container: 'Containerauflieger',
      tank: 'Tankauflieger',
      timber: 'Holzauflieger',
    },
  ],
  [
    'Landwirtschaft',
    {
      tractor: 'Traktor',
      giant: 'Großer Traktor',
      combine: 'Mähdrescher',
      chopper: 'Feldhäcksler',
      beet: 'Rübenroder',
      telehandler: 'Teleskoplader',
      forklift: 'Gabelstapler',
      heavyForklift: 'Großer Stapler',
    },
  ],
  [
    'Hinter dem Traktor',
    {
      tipper: 'Kipper',
      bales: 'Ballenwagen',
      wagon: 'Ladewagen',
      plough: 'Pflug',
      harrow: 'Egge',
      drill: 'Sämaschine',
      sprayer: 'Spritze',
      slurry: 'Güllefass',
      spreader: 'Miststreuer',
      mower: 'Mähwerk',
      rake: 'Schwader',
      baler: 'Ballenpresse',
    },
  ],
  [
    'Anhänger',
    {
      boxTrailer: 'Kastenanhänger',
      flatTrailer: 'Pritschenanhänger',
      rampTrailer: 'Rampenanhänger',
      horseBox: 'Pferdeanhänger',
      horseCart: 'Offener Pferdewagen',
      horseVan: 'Großer Pferdeanhänger',
      smallBoatTrailer: 'Kleiner Bootsanhänger',
      largeBoatTrailer: 'Großer Bootsanhänger',
    },
  ],
  [
    'Kutschen',
    {
      landau: 'Kutsche',
      prairie: 'Planwagen',
      gig: 'Einspänner',
      sleigh: 'Weihnachtsschlitten',
    },
  ],
  [
    'Hubschrauber',
    {
      policeHelicopter: 'Polizeihubschrauber',
      rescueHelicopter: 'Rettungshubschrauber',
    },
  ],
  [
    'Boote',
    {
      pedalo: 'Tretboot',
      swan: 'Schwanenboot',
      motorboat: 'Motorboot',
      rowboat: 'Ruderboot',
      sailboat: 'Segelboot',
      dinghy: 'Schlauchboot',
    },
  ],
]
const look = P.du,
  $ = (id: string) => document.getElementById(id)!
interface V extends Motion {
  kind: KindName
  name: string
  size: Drive
  k: Kind
  home: [number, number]
  dir: Dir
  gone: number
  high?: number
  aloft?: boolean
  towedBy?: V
  tows?: V
  jump: number
  last?: Part[]
  row: number
}

// Der Platz: Reihen von Fahrzeugen, dazwischen Fahrspuren, außen herum eine Straße
const LOT = { x: 110, y: 120, w: 470 },
  W = LOT.w + 220,
  GAP = 14
const all: V[] = [],
  labels: [string, number, number][] = [],
  lines: [number, number, number][] = []
let y = LOT.y,
  pier = 0
const sideLength = (k: Kind) =>
  k.pushed || k.walked
    ? 44
    : k.flies && !k.drawn
      ? 104
      : k.size.length + (k.size.eye ? 4 : 0)
ROWS.forEach(([title, row], r) => {
  const boats = title === 'Boote'
  if (boats) {
    y += 46
    pier = y
    y += 16
  }
  let x = LOT.x,
    first = true
  const start = all.length
  for (const [kind, name] of Object.entries(row) as [KindName, string][]) {
    const k = KINDS[kind] as Kind,
      long = Math.max(26, sideLength(k))
    if (x + long > LOT.x + LOT.w) {
      x = LOT.x
      y += 84
      first = false
    }
    if (x === LOT.x) {
      const tall = k.flies || title === 'Kutschen' || boats ? 64 : 46
      y += first ? tall + 14 : tall - 20
    }
    if (x === LOT.x && first) {
      labels.push([
        title,
        LOT.x,
        y - (k.flies || title === 'Kutschen' || boats ? 64 : 46),
      ])
    }
    const v: V = {
      kind,
      name,
      k,
      size: k.size,
      x: x + long / 2,
      y,
      angle: 0,
      speed: 0,
      home: [x + long / 2, y],
      dir: 2,
      gone: 0,
      jump: 0,
      row: r,
    }
    if (!boats) lines.push([x - GAP / 2, y, long + GAP])
    all.push(v)
    x += long + GAP
    first = false
  }
  void start
  y += 62
})
const SHORE = pier,
  H = y + 120,
  water = (_x: number, v: number) => v > SHORE
const trees: { x: number; y: number; c: Canvas; r: number }[] = []
for (let i = 0; i < 150; i++) {
  const left = hash(i, 1) < 0.5,
    tx = left ? hash(i, 2) * 26 : W - hash(i, 2) * 26,
    ty = 20 + (i / 150) * (SHORE - 40) + hash(i, 3) * 8
  trees.push({
    x: tx,
    y: ty,
    c:
      hash(i, 4) < 0.35
        ? bush('sommer', i)
        : tree(
            'sommer',
            ['eiche', 'birke', 'linde', 'tanne'][Math.floor(hash(i, 5) * 4)],
            i,
          ),
    r: 4,
  })
}
for (let i = 0; i < 22; i++)
  trees.push({
    x: 14 + i * 32 + hash(i, 7) * 10,
    y: 16 + hash(i, 8) * 14,
    c: tree('sommer', ['eiche', 'linde', 'tanne'][i % 3], i + 200),
    r: 4,
  })

// Boden aus Kacheln, damit er schnell fertig ist
const T = 96
const tile = (paint: (g: Ctx) => void): Canvas => {
  const [c, g] = mk(T, T)
  paint(g)
  return c
}
const speck = (
  g: Ctx,
  n: number,
  seed: number,
  cols: string[],
  w: number,
  h: number,
) => {
  for (let i = 0; i < n; i++)
    R(
      g,
      Math.floor(hash(i, seed) * T * 2) / 2,
      Math.floor(hash(i, seed + 1) * T * 2) / 2,
      w,
      h,
      cols[Math.floor(hash(i, seed + 2) * cols.length)],
    )
}
const grass = tile((g) => {
    R(g, 0, 0, T, T, '#64b341')
    speck(g, 900, 11, ['#55a53a', '#7cc64c'], 0.5, 2)
    speck(g, 160, 21, ['#3c8430'], 0.5, 1.5)
    speck(g, 12, 31, ['#ffd23c', '#fff', '#ff5a47'], 1, 1)
  }),
  tar = tile((g) => {
    R(g, 0, 0, T, T, '#6a6872')
    speck(g, 900, 41, ['#62606a', '#73717b', '#7b7983'], 1, 0.5)
    speck(g, 120, 51, ['#57555f'], 1.5, 0.5)
  }),
  lotTile = tile((g) => {
    R(g, 0, 0, T, T, '#8d8a90')
    speck(g, 900, 61, ['#86838a', '#96939a', '#9d9aa0'], 1, 0.5)
    speck(g, 90, 71, ['#77747c'], 1, 0.5)
  }),
  sea = tile((g) => {
    R(g, 0, 0, T, T, '#3f8fc4')
    speck(g, 130, 81, ['#4a9bd0', '#5aabdc'], 5, 0.5)
    speck(g, 60, 91, ['#357fb4'], 6, 1)
  })
const [ground, gg] = mk(W, H)
const fill = (c: Canvas, x0: number, y0: number, w: number, h: number) => {
  gg.save()
  gg.beginPath()
  gg.rect(x0, y0, w, h)
  gg.clip()
  for (let b = Math.floor(y0 / T) * T; b < y0 + h; b += T)
    for (let a = Math.floor(x0 / T) * T; a < x0 + w; a += T) put(gg, c, a, b)
  gg.restore()
}
fill(grass, 0, 0, W, H)
const road = (x0: number, y0: number, w: number, h: number) => {
  R(gg, x0 - 3, y0 - 3, w + 6, h + 6, '#bdb9ad')
  fill(tar, x0, y0, w, h)
}
const RX = 42,
  RY = 56,
  RW = 44,
  RB = SHORE - 62
road(RX, RY, W - 2 * RX, RB - RY + RW)
R(
  gg,
  RX + RW - 3,
  RY + RW - 3,
  W - 2 * (RX + RW) + 6,
  RB - RY - RW + 6,
  '#bdb9ad',
)
fill(lotTile, RX + RW, RY + RW, W - 2 * (RX + RW), RB - RY - RW)
for (let a = RX + RW; a < W - RX - RW; a += 18)
  for (const b of [RY, RB]) R(gg, a, b + RW / 2, 9, 1, '#f0eee4')
for (let b = RY + RW; b < RB; b += 18)
  for (const a of [RX, W - RX - RW]) R(gg, a + RW / 2, b, 1, 9, '#f0eee4')
for (const [a, b, w] of lines) {
  R(gg, a, b - 12, 1, 22, '#e8e5da')
  R(gg, a + w, b - 12, 1, 22, '#e8e5da')
}
// Ufer und Steg
R(gg, 0, SHORE - 7, W, 8, '#dcc48a')
fill(sea, 0, SHORE, W, H - SHORE)
R(gg, 0, SHORE, W, 1.5, '#a8dcec')
for (let a = 0; a < W; a += 1)
  if (noise(a, 3, 9, 5) > 0.5) R(gg, a, SHORE + 1.5, 1, 1, '#a8dcec')
R(gg, W / 2 - 8, SHORE - 10, 16, 30, '#8a5f38')
for (let b = 0; b < 30; b += 3)
  R(gg, W / 2 - 8, SHORE - 10 + b, 16, 2.5, '#b98550')
gg.font = "500 13px 'Pixelify Sans',sans-serif"
gg.fillStyle = '#fff6dc'
const letter = () => {
  for (const [t, a, b] of labels) {
    const on = b > SHORE ? '#fff6dc' : '#4a464e'
    gg.fillStyle = on
    gg.fillText(t, a, b)
  }
}
document.fonts.load("500 13px 'Pixelify Sans'").then(letter, letter)

type Mode = 'flat' | 'soft' | 'now'
let mode: Mode = 'soft',
  flatMode = true,
  me = { x: LOT.x + 62, y: all[0].y + 24, side: 0 as Dir, gone: 0 },
  cur: V | undefined,
  free = new Set<V>(),
  paused = false,
  lastSide: 1 | 2 = 2
const stick = { x: 0, y: 0, id: -1, ox: 0, oy: 0, moved: false },
  keys = new Set<string>()
const tows = (v: V) =>
  v.size.hitch !== undefined && !v.size.light && !v.size.eye
const fits = (v: V, t: V) =>
  !!t.size.eye &&
  tows(v) &&
  !!v.size.plate === !!t.size.plate &&
  (v.size.plate ||
    v.kind === 'tractor' ||
    v.kind === 'giant' ||
    t.k.light === 'every' ||
    (t.k.light === 'strong' && !!v.k.strong))
const foot = (s: Drive): Drive => ({
  ...s,
  length: Math.min(s.length, 26),
  width: Math.min(s.width, 12),
})
const ground1 = (v?: V): Ground => ({
  road: () => true,
  blocked: (a, b) => {
    const boat = !!v?.k.boat
    if (a < 6 || b < 12 || a > W - 6 || b > H - 8) return true
    if (boat !== water(a, b))
      return !(!v && Math.abs(a - W / 2) < 7 && b < SHORE + 19)
    for (const t of trees)
      if (Math.abs(a - t.x) < t.r && Math.abs(b - t.y) < 3) return true
    for (const o of all)
      if (
        o !== v &&
        o !== v?.tows &&
        !o.high &&
        !free.has(o) &&
        distance(o, foot(o.size), a, b) < 0
      )
        return true
    return false
  },
})
const dirOf = (angle: number, old: Dir): Dir => {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    side = old === 1 || old === 2
  return Math.abs(c) + (side ? 0.12 : -0.12) > Math.abs(s)
    ? c > 0
      ? 2
      : 1
    : s > 0
      ? 0
      : 3
}
const near = () => {
  let best: V | undefined,
    d = 34
  for (const v of all) {
    const e = distance(v, v.size, me.x, me.y)
    if (e < d && !v.towedBy) {
      d = e
      best = v
    }
  }
  return best
}
/** Alles, was jetzt im Weg steht, gibt ihn beim Losfahren frei. */
const pullOut = (v: V) => {
  free = new Set(
    all.filter(
      (o) => o !== v && distance(o, o.size, v.x, v.y) < v.size.length / 2 + 34,
    ),
  )
}
let hint = 0
function say(text: string, seconds = 4) {
  $('say').textContent = text
  $('say').hidden = false
  hint = seconds
}
function hook(v: V, t: V) {
  v.tows = t
  t.towedBy = v
  t.speed = 0
}
function board(v: V) {
  if (v.towedBy) v = v.towedBy
  if (cur && cur !== v) {
    cur.speed = 0
    if (cur.high) {
      cur.high = 0
      cur.aloft = false
    }
  }
  if (v.size.eye) {
    // Ein Anhänger fährt nicht allein: ein passendes Fahrzeug spannt sich davor.
    const p = all.find(
      (o) =>
        o.kind ===
        (v.size.plate
          ? 'unit'
          : v.k.light === 'every'
            ? 'car'
            : v.k.light === 'strong'
              ? 'offroader'
              : 'tractor'),
    )!
    if (p.tows) drop(p)
    v.y += 30
    const along = v.size.eye - p.size.hitch!,
      [x, yy] = place(v, along + (v.size.axle ?? 0), 0)
    Object.assign(p, {
      x,
      y: yy,
      angle: v.angle,
      speed: 0,
      dir: dirOf(v.angle, p.dir),
    })
    hook(p, v)
    cur = p
    pullOut(p)
    say(`${p.name} mit ${v.name}`)
  } else {
    cur = v
    pullOut(v)
    say(
      v.name + (v.k.flies ? ': erst „Abheben“, dann fliegen' : ''),
      v.k.flies ? 5 : 2.5,
    )
  }
  if (cur.k.drawn) lastSide = 2
  ui()
}
/** Flach gesehen liegt der Anhänger nach oben und unten näher am Fahrzeug. */
function shownY(t: V) {
  const p = t.towedBy
  if (!p) return t.y
  return (
    p.y +
    (t.y - p.y) *
      (mode === 'soft' ? NEAR : 1 - 0.68 * Math.abs(Math.sin(p.angle)))
  )
}
function drop(v: V) {
  const t = v.tows
  if (t) {
    // Er bleibt stehen, wo man ihn sieht.
    if (flatMode) t.y = shownY(t)
    t.towedBy = undefined
    v.tows = undefined
    free.add(t)
  }
}
function leave() {
  if (!cur) return
  if (cur.high) {
    cur.aloft = false
    say('Landet …', 2)
    return
  }
  const v = cur
  v.speed = 0
  cur = undefined
  free.clear()
  const g = ground1()
  search: for (let r = 8; r < 900; r += 6)
    for (const a of [1, 3, 0.5, 2.5, 2, 0, 4, 5, 6]) {
      const x = v.x + Math.cos((a * Math.PI) / 2) * (r + 4),
        yy = v.y + Math.sin((a * Math.PI) / 2) * r
      if (!g.blocked(x, yy)) {
        me = { x, y: yy, side: 0, gone: 0 }
        break search
      }
    }
  ui()
}
function tidy() {
  cur = undefined
  free.clear()
  for (const v of all)
    Object.assign(v, {
      x: v.home[0],
      y: v.home[1],
      angle: 0,
      speed: 0,
      dir: 2,
      high: 0,
      aloft: false,
      tows: undefined,
      towedBy: undefined,
    })
  me = { x: LOT.x + 62, y: all[0].y + 24, side: 0, gone: 0 }
  ui()
}
let extra: (() => void) | undefined
function ui() {
  const n = cur ? undefined : near(),
    use = $('use') as HTMLButtonElement,
    ex = $('extra') as HTMLButtonElement
  let label = ''
  extra = undefined
  if (cur) {
    const v = cur,
      t = v.tows
        ? undefined
        : all.find(
            (o) =>
              fits(v, o) &&
              !o.towedBy &&
              distance(o, o.size, v.x, v.y) < v.size.length / 2 + 22,
          )
    if (v.k.flies) {
      label = v.aloft ? 'Landen' : 'Abheben'
      extra = () => {
        v.aloft = !v.aloft
      }
    } else if (v.k.jump) {
      label = 'Springen'
      extra = () => {
        v.jump ||= 0.001
      }
    } else if (v.tows) {
      label = 'Abhängen'
      extra = () => drop(v)
    } else if (t) {
      label = 'Anhängen'
      extra = () => {
        hook(v, t)
        say(`${t.name} angehängt`, 2)
      }
    }
  }
  if (ex.textContent !== label) ex.textContent = label
  ex.hidden = !label
  const text = cur
    ? 'Aussteigen'
    : n
      ? n.size.eye
        ? 'Anspannen'
        : n.k.pushed || n.k.walked
          ? 'Nehmen'
          : n.k.open
            ? 'Aufsteigen'
            : 'Einsteigen'
      : ''
  if (use.textContent !== text) use.textContent = text
  use.hidden = !text
}
$('use').onclick = () => {
  if (cur) leave()
  else {
    const n = near()
    if (n) board(n)
  }
}
$('extra').onclick = () => {
  extra?.()
  ui()
}
const setMode = (m: Mode) => {
  mode = m
  flatMode = m !== 'now'
  for (const id of ['flat', 'soft', 'now'])
    $(id).setAttribute('aria-pressed', String(id === m))
}
for (const id of ['flat', 'soft', 'now'] as Mode[])
  $(id).onclick = () => setMode(id)
const thumbs: [HTMLElement, V][] = []
const list = $('list')
ROWS.forEach(([title], r) => {
  const h = document.createElement('h2'),
    g = document.createElement('div')
  h.textContent = title
  g.className = 'grid'
  for (const v of all.filter((o) => o.row === r)) {
    const b = document.createElement('button')
    b.textContent = v.name
    b.onclick = () => {
      $('sheet').hidden = true
      paused = false
      board(v)
    }
    g.append(b)
    thumbs.push([b, v])
  }
  list.append(h, g)
})
$('all').onclick = () => {
  $('sheet').hidden = false
  paused = true
}
$('close').onclick = () => {
  $('sheet').hidden = true
  paused = false
}
$('tidy').onclick = () => {
  tidy()
  $('sheet').hidden = true
  paused = false
}

const canvas = $('game') as HTMLCanvasElement,
  ctx = canvas.getContext('2d')!,
  knob = $('stick')
let S = 4,
  camX = me.x,
  camY = me.y,
  dpr = 1
const resize = () => {
  dpr = Math.min(3, devicePixelRatio || 1)
  canvas.width = Math.round(innerWidth * dpr)
  canvas.height = Math.round(innerHeight * dpr)
}
addEventListener('resize', resize)
resize()
const centre = (): [number, number] =>
  cur ? [cur.x, cur.y - 14 - (cur.high ?? 0) * 0.6] : [me.x, me.y - 12]
canvas.addEventListener('pointerdown', (e) => {
  if (stick.id >= 0) return
  canvas.setPointerCapture(e.pointerId)
  Object.assign(stick, {
    id: e.pointerId,
    ox: e.clientX,
    oy: e.clientY,
    x: 0,
    y: 0,
    moved: false,
  })
})
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return
  let dx = e.clientX - stick.ox,
    dy = e.clientY - stick.oy
  const d = Math.hypot(dx, dy)
  if (d > 9) stick.moved = true
  if (!stick.moved) return
  if (d > 46) {
    dx *= 46 / d
    dy *= 46 / d
  }
  stick.x = dx / 46
  stick.y = dy / 46
  Object.assign(knob.style, {
    left: stick.ox + 'px',
    top: stick.oy + 'px',
    bottom: 'auto',
    margin: '-56px 0 0 -56px',
    display: 'block',
  })
  ;(knob.firstElementChild as HTMLElement).style.transform =
    `translate(${dx}px,${dy}px)`
})
const lift = (e: PointerEvent) => {
  if (e.pointerId !== stick.id) return
  if (!stick.moved && e.type === 'pointerup') {
    const x = camX + ((e.clientX - innerWidth / 2) * dpr) / S,
      yy = camY + ((e.clientY - innerHeight / 2) * dpr) / S
    const v = all
      .filter(
        (o) =>
          Math.abs(x - o.x) < Math.max(13, sideLength(o.k) / 2) &&
          yy < o.y + 10 &&
          yy > o.y - (o.k.flies ? 40 : 34),
      )
      .sort((a, b) => b.y - a.y)[0]
    if (v && v !== cur && !(cur && v.towedBy === cur)) board(v)
  }
  Object.assign(stick, { id: -1, x: 0, y: 0 })
  knob.removeAttribute('style')
  ;(knob.firstElementChild as HTMLElement).style.transform = ''
}
canvas.addEventListener('pointerup', lift)
canvas.addEventListener('pointercancel', lift)
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('sheet').hidden = true
    paused = false
  }
  if (paused || e.ctrlKey || e.metaKey) return
  const k = e.key.toLowerCase()
  if (/^(arrow|[wasd]$)/.test(k)) {
    keys.add(k)
    e.preventDefault()
  }
  if (e.repeat) return
  if (k === 'e') $('use').click()
  if (k === ' ' && !(e.target instanceof HTMLButtonElement)) {
    $('extra').click()
    e.preventDefault()
  }
  if (k === 'v')
    setMode(mode === 'flat' ? 'soft' : mode === 'soft' ? 'now' : 'flat')
})
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
addEventListener('blur', () => keys.clear())
function wish(): [number, number] {
  const on = (...k: string[]) => +k.some((n) => keys.has(n)),
    x = on('d', 'arrowright') - on('a', 'arrowleft'),
    yy = on('s', 'arrowdown') - on('w', 'arrowup')
  if (x || yy) {
    const d = Math.hypot(x, yy)
    return [x / d, yy / d]
  }
  return [stick.x, stick.y]
}

function step(dt: number) {
  const [dx, dy] = wish()
  if (!cur) {
    const d = Math.hypot(dx, dy)
    if (d < 0.15) {
      me.gone = 0
      return
    }
    const g = ground1(),
      way = 78 * dt,
      nx = me.x + dx * way,
      ny = me.y + dy * way
    // Zu Fuß geht man zwischen den Fahrzeugen durch.
    free = new Set(all)
    if (!g.blocked(nx, me.y)) me.x = nx
    if (!g.blocked(me.x, ny)) me.y = ny
    me.gone += way * d
    me.side = dirOf(Math.atan2(dy, dx), me.side)
    return
  }
  const v = cur,
    g = ground1(v),
    { x, y: yy } = v
  for (const o of free)
    if (o !== v.tows && distance(o, o.size, v.x, v.y) > v.size.length / 2 + 16)
      free.delete(o)
  if (v.k.flies) {
    fly(
      {
        road: () => true,
        blocked: (a, b) => a < 20 || a > W - 20 || b < 40 || b > SHORE - 8,
      },
      (a, b) => a > 20 && a < W - 20 && b > 40 && b < H - 20,
      v,
      dx,
      dy,
      dt,
      undefined,
      v.k.flies,
    )
  } else {
    const size = {
        ...foot(v.size),
        ...(v.kind === 'sled'
          ? { speed: 110, power: 90, radius: 20 }
          : v.k.boat
            ? { speed: Math.max(v.size.speed, v.size.offroad) }
            : {}),
        // Flach gezeichnet dreht es einfach um, statt rückwärts zu fahren.
        ...(mode === 'flat' && !v.tows ? { light: true as const } : {}),
      },
      t = v.tows
    drive(g, v, size, dx, dy, dt, undefined, undefined, { fast: () => true })
    if (t) Object.assign(t, follow(v, v.size, { at: t, size: t.size }))
    if (t) {
      const turn = dirOf(t.angle, t.dir)
      t.dir = turn
      t.gone += Math.abs(v.speed) * dt
    }
  }
  v.dir = dirOf(v.angle, v.dir)
  if (v.dir === 1 || v.dir === 2) lastSide = v.dir
  v.gone += Math.hypot(v.x - x, v.y - yy)
  if (v.jump) {
    v.jump += dt
    if (v.jump > 0.55) v.jump = 0
  }
}
const PACE: Partial<Record<KindName, number>> = {
  bicycle: 9,
  postBike: 9,
  skates: 16,
  iceskates: 15,
  skateboard: 20,
  barrow: 7,
  palletJack: 7,
  landau: 9,
  prairie: 9,
  gig: 9,
  sleigh: 26,
}
let time = 0
const warm = new Set<string>()
/** Erst die Form vorbereiten, damit nichts stockt. */
function ready(v: V, driven: boolean, until: number) {
  const key = v.kind + driven
  if (warm.has(key)) return true
  const list = [
    ...(driven ? v.k.driven : [v.k.empty]),
    ...(driven && v.k.jump ? v.k.jump : []),
    ...(v.k.team ? [v.k.team.pole.model] : []),
  ]
  if (!list.every((m) => prepare(m, until))) return false
  warm.add(key)
  return true
}
let spare = true,
  ahead: Soft | undefined
/** Zeichnet die nächsten Richtungen schon vor, während noch Zeit ist. */
function prepareTurn(until: number) {
  if (!ahead) return
  for (const by of [1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8, -8]) {
    if (performance.now() > until) return
    const p = { ...ahead, heading: (ahead.heading + by + 32) % 32 }
    if (!drawn(p)) soft(p, look)
  }
}
/** Auch auf langsamen Handys kommt in jedem Bild mindestens ein Fahrzeug voran. */
const more = (until: number) => {
  const now = performance.now()
  if (now < until || !spare) return until
  spare = false
  return now + 14
}
function partsOf(v: V, until: number): Part[] {
  const driven = v === cur,
    moving = Math.abs(v.speed) > 4,
    n = frames(v.kind),
    fast = v.k.flies && !v.k.drawn
  let f = fast
    ? Math.floor(time * 18) % 4
    : Math.floor(v.gone / (PACE[v.kind] ?? 12)) % (v.k.team ? 4 : n)
  if (!driven) f = 0
  else if (v.k.team) f = moving ? f + 1 : 0
  else if (!moving && (v.k.pushed || v.k.walked || v.kind === 'iceskates'))
    f = 0
  const jump = v.jump > 0 && driven,
    blue = driven && v.k.blue ? Math.floor(time * 5) % 2 : -1
  if (jump && v.k.jump)
    f = Math.min(
      v.k.jump.length - 1,
      Math.floor((v.jump / 0.55) * v.k.jump.length),
    )
  if (mode === 'soft' && !v.k.drawn) {
    if (
      !warm.has(v.kind + driven) &&
      !ready(v, driven, driven ? performance.now() + 14 : more(until))
    )
      return v.last ?? []
    const p: Soft = {
      kind: v.kind,
      heading: headingOf(v),
      f,
      driven,
      jump,
      blue,
    }
    // Je Bild nur so viel zeichnen, dass nichts ruckelt; das alte Bild steht so lange.
    if (
      !drawn(p) &&
      v.last?.length &&
      performance.now() >= (driven ? until + 40 : more(until))
    )
      return v.last
    if (driven) ahead = p
    return (v.last = [[soft(p, look), 0, 0]])
  }
  if (flatMode || v.k.drawn) {
    if (
      !warm.has(v.kind + driven) &&
      !ready(v, driven, driven ? performance.now() + 14 : more(until))
    )
      return v.last ?? []
    const d = v.k.drawn ? (driven ? lastSide : v.dir === 1 ? 1 : 2) : v.dir
    return (v.last = [
      [flat({ kind: v.kind, d, f, driven, jump, blue }, look), 0, 0],
    ])
  }
  const w: Want = {
      kind: v.kind,
      heading: headingOf(v),
      f,
      driven,
      colour: 0,
      jump,
      blue: Math.max(-1, blue),
    },
    j = today(w, look)
  if (!j.parts) {
    j.work(more(until))
    return j.parts ?? v.last ?? []
  }
  return (v.last = j.parts)
}
let shown = true,
  missing = false
function draw() {
  spare = true
  ahead = undefined
  const g = ctx,
    until = performance.now() + 9,
    big = cur ? sideLength(cur.k) + (cur.tows ? cur.tows.size.length : 0) : 0
  const aim =
      Math.min(3, Math.max(1.9, innerWidth / 250)) * (big > 90 ? 0.68 : 1),
    s = Math.max(2, 2 * Math.round((aim * dpr) / 2))
  S = s
  const vw = canvas.width / s,
    vh = canvas.height / s
  const keep = (c: number, v: number, size: number) =>
    size < v ? size / 2 : Math.max(v / 2, Math.min(size - v / 2, c))
  const [cx, cy] = centre(),
    k = shown ? 1 : 0.14
  camX += (keep(cx, vw, W) - camX) * k
  camY += (keep(cy, vh, H) - camY) * k
  shown = false
  if (Math.hypot(cx - camX, cy - camY) > 400) shown = true
  const snap = (v: number) => Math.round(v * 2) / 2,
    ox = snap(camX - vw / 2),
    oy = snap(camY - vh / 2)
  g.setTransform(s, 0, 0, s, 0, 0)
  g.imageSmoothingEnabled = false
  g.fillStyle = '#55a53a'
  g.fillRect(0, 0, vw, vh)
  const sx = Math.max(0, ox),
    sy = Math.max(0, oy),
    sw = Math.min(W, ox + vw) - sx,
    sh = Math.min(H, oy + vh) - sy
  if (sw > 0 && sh > 0)
    g.drawImage(
      ground,
      sx * 2,
      sy * 2,
      sw * 2,
      sh * 2,
      sx - ox,
      sy - oy,
      sw,
      sh,
    )
  for (let i = 0; i < 60; i++) {
    const on = (time * 0.35 + hash(i, 5)) % 1
    if (on < 0.5)
      R(
        g,
        snap(hash(i, 6) * W) - ox,
        snap(SHORE + 12 + hash(i, 7) * (H - SHORE - 20)) - oy,
        5 + on * 6,
        0.5,
        '#a8dcec',
      )
  }
  const items: [number, () => void][] = [],
    sees = (x: number, yy: number, r: number) =>
      x > ox - r && x < ox + vw + r && yy > oy - 12 && yy < oy + vh + r
  for (const t of trees)
    if (sees(t.x, t.y, 90))
      items.push([
        t.y,
        () =>
          put(g, t.c, snap(t.x - t.c.w / 2) - ox, snap(t.y - t.c.h + 3) - oy),
      ])
  const order = cur ? [cur, ...all.filter((v) => v !== cur)] : all
  missing = false
  for (const v of order) {
    if (!sees(v.x, v.y - (v.high ?? 0), 110)) continue
    const parts = partsOf(v, until),
      p = v.towedBy
    let yy = v.y
    if (!parts.length) {
      missing = true
      continue
    }
    // Flach gesehen ist alles nach oben und unten kürzer, auch der Abstand zum Anhänger.
    if (flatMode) yy = shownY(v)
    const high = v.high ?? 0,
      hop = v.jump ? Math.sin((v.jump / 0.55) * Math.PI) * 13 : 0,
      side = v.dir === 1 || v.dir === 2,
      c = Math.abs(Math.cos(v.angle)),
      turn = Math.abs(Math.sin(v.angle))
    items.push([
      yy + (p && side ? 0.1 : 0),
      () => {
        const x = snap(v.x) - ox,
          b = snap(yy) - oy
        if ((flatMode && !v.k.boat && !v.k.drawn) || hop || (high && flatMode))
          shade(
            g,
            x,
            b + 1,
            v.k.pushed || v.k.walked
              ? side
                ? 15
                : 7
              : mode === 'soft'
                ? (c * v.size.length + turn * v.size.width) / 2 + 2 * turn
                : side
                  ? v.size.length / 2
                  : v.size.width / 2 + 2,
            mode === 'soft'
              ? 2.5 + turn * c * Math.min(8, v.size.length / 9) + turn * 1.5
              : side
                ? 2.5
                : 4,
          )
        for (const [q, a, c] of parts)
          put(
            g,
            q.c as Pic['c'],
            x + snap(a - q.dx),
            b + snap(c - q.dy - high - (flatMode ? hop : 0)),
          )
      },
    ])
  }
  if (!cur) {
    const d = me.side,
      f = me.gone ? Math.floor(me.gone / 7) % 4 : 0
    items.push([
      me.y,
      () => {
        const c = person(look, d, f),
          x = snap(me.x) - ox,
          b = snap(me.y) - oy
        shade(g, x, b, 6, 2)
        put(g, c, x - c.w / 2, b - c.h + 1)
      },
    ])
  }
  if (!cur) {
    const n = near()
    if (n) {
      items.push([
        1e9,
        () => {
          const b = Math.round(Math.sin(time * 5)) / 2,
            x = snap(n.x) - ox,
            t = snap(n.y - 42 - (n.k.boat ? 6 : 0)) - oy + b
          R(g, x - 3.5, t, 7, 2, '#4a2410')
          R(g, x - 2.5, t + 2, 5, 1.5, '#4a2410')
          R(g, x - 1.5, t + 3.5, 3, 1.5, '#4a2410')
          R(g, x - 2.5, t + 0.5, 5, 1, '#ffd24a')
          R(g, x - 1.5, t + 1.5, 3, 1.5, '#ffd24a')
        },
      ])
    }
  }
  items.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f())
}
/** Die kleinen Bilder der Liste, eins nach dem anderen. */
function thumb(until: number) {
  while (thumbs.length && performance.now() < until) {
    const [b, v] = thumbs[0]
    if (!ready(v, false, until)) return
    const { c } = flat({ kind: v.kind, d: 2, f: 0, driven: false }, look),
      m = document.createElement('canvas')
    m.width = c.width
    m.height = c.height
    m.getContext('2d')!.drawImage(c, 0, 0)
    m.style.width = c.width * (c.width < 70 ? 1 : 0.75) + 'px'
    b.prepend(m)
    thumbs.shift()
  }
}
let before = performance.now(),
  uiAt = 0
function loop(now: number) {
  requestAnimationFrame(loop)
  const dt = Math.min(0.05, (now - before) / 1000)
  before = now
  if (!paused) {
    time += dt
    step(dt / 2)
    step(dt / 2)
    draw()
    if (now > uiAt) {
      ui()
      uiAt = now + 150
    }
    if (hint && (hint -= dt) <= 0) {
      hint = 0
      $('say').hidden = true
    }
  }
  if (!paused && !missing) prepareTurn(now + 11)
  if (paused || !missing) thumb(performance.now() + (paused ? 12 : 3))
}
const touch = matchMedia('(pointer:coarse)').matches
say(
  touch
    ? 'Ziehen: laufen und fahren. Auf ein Fahrzeug tippen: einsteigen.'
    : 'Pfeiltasten: laufen und fahren. E: ein- und aussteigen. Oder ein Fahrzeug anklicken.',
  7,
)
// Nach einer neuen Fassung geht es dort weiter, wo man war.
const hot = (window as any).claude?.hot
hot?.snapshot?.(() => ({
  f: mode,
  me,
  kind: cur?.kind,
  at: cur && [cur.x, cur.y, cur.angle],
}))
const start = (d: any) => {
  if (d?.me) {
    if (['flat', 'soft', 'now'].includes(d.f)) setMode(d.f)
    me = { ...me, x: d.me.x, y: d.me.y }
    const v = all.find((o) => o.kind === d.kind)
    if (v) {
      ;[v.x, v.y, v.angle] = d.at
      board(v)
    }
  }
  ui()
  requestAnimationFrame(loop)
}
if (hot?.ready) hot.ready(start)
else start(hot?.data)
;(window as any).demo = {
  all,
  board,
  leave,
  me: () => me,
  cur: () => cur,
  setMode,
  left: () => thumbs.length,
}
