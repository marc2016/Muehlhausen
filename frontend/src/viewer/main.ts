import { AFTERNOON, SUNNY } from '../map/cast'
import '@fontsource/press-start-2p'
import './style.css'

import { raw } from '../map/art'
import { fetchMap } from '../map/files'
import { GameMap, M, type World } from '../map/map'
import { type Piece, spanOf } from '../map/paint'
import { Painter } from '../map/painter'
import { recall, remember } from '../storage'
import { type Camera, coarseFor, inside, zoomed } from './camera'
import { FAR, farName } from './far'
import { PLACES } from './places'
import { type Hint, type Point, Points } from './points'

/** So many finished squares are kept. */
const KEPT = 500
/** So near the middle, in pixels, a tap is meant for the cross. */
const CROSS = 30
/** A finger that moves less than this many pixels taps. */
const STILL = 8

const find = <T extends Element = HTMLElement>(selector: string) =>
    document.querySelector<T>(selector)!,
  canvas = find<HTMLCanvasElement>('#map'),
  g = canvas.getContext('2d')!,
  marks = find('#marks'),
  where = find('#where'),
  street = find('#street'),
  state = find('#state'),
  card = find<HTMLFormElement>('#card'),
  text = find<HTMLInputElement>('#text'),
  open = find('#open'),
  list = find('#list')

const files = await fetchMap().catch((error: unknown) => {
  where.textContent = 'Karte nicht geladen'
  throw error
})
const whole = files.world as World,
  world = { ...whole, things: whole.things.filter(([kind]) => kind !== 'car') },
  images = files.ground,
  // Without snow, which would hide the ground.
  map = new GameMap(world, images, 'sommer'),
  painter = new Painter(map, world, images, false),
  plain = map.overview(),
  bounds = { left: map.left, right: map.right, bottom: map.H }

let size = { w: innerWidth, h: innerHeight },
  ratio = 1,
  /** The point whose text is written. */
  chosen = '',
  hint: Hint | undefined,
  drawn = ''

painter.wear({
  season: 'sommer',
  advent: false,
  thaw: false,
  lit: false,
  cast: AFTERNOON,
})

const { start } = map.world,
  places = [...PLACES, { name: 'Mühlhausen', x: start.x, y: start.y, zoom: 6 }],
  // Under a name of its own, so that it opens in Unna for those who know the old map.
  [x, y, zoom] = (recall('viewer.town') ?? '').split(',').map(Number)
let camera: Camera = zoom ? { x, y, zoom } : places[0]

const points = new Points(() => showPoints())

// ---- The picture

interface Square {
  picture: HTMLCanvasElement
  coarse: number
  u: number
  v: number
}
const squares = new Map<string, Square>()

/** The ground and what stands on it in one picture, once both are there. */
function square(u: number, v: number, coarse: number, missing: Piece[]) {
  const key = `${coarse},${u},${v}`,
    kept = squares.get(key)
  if (kept) {
    squares.delete(key)
    squares.set(key, kept)
    return
  }
  const pieces = (['ground', 'shade', 'standing'] as const).map((layer) => ({
      layer,
      u,
      v,
      coarse,
      still: true,
    })),
    pictures = pieces.map((piece) => painter.get(piece))
  pictures.forEach((one, i) => one ?? missing.push(pieces[i]))
  const [ground, shade, standing] = pictures
  if (!ground || !shade || !standing) return
  const [picture, pen] = raw(ground.width, ground.height)
  pen.drawImage(ground, 0, 0)
  pen.globalAlpha = SUNNY
  pen.imageSmoothingEnabled = false
  pen.drawImage(shade, 0, 0, ground.width, ground.height)
  pen.globalAlpha = 1
  pen.drawImage(standing, 0, 0)
  squares.set(key, { picture, coarse, u, v })
  if (squares.size > KEPT) squares.delete(squares.keys().next().value!)
}

/** The pictures made beforehand, by their names. Without one the plain colours do. */
const afar = new Map<string, HTMLImageElement>()
let arrived = 0
function painted(name: string): HTMLImageElement | undefined {
  let one = afar.get(name)
  if (!one) {
    afar.set(name, (one = new Image()))
    one.onload = () => arrived++
    one.src = name
  }
  return one.complete && one.naturalWidth ? one : undefined
}

function draw() {
  const { w, h } = size,
    { x, y, zoom } = camera,
    scale = zoom * ratio,
    left = x - w / 2 / zoom,
    top = y - h / 2 / zoom,
    right = left + w / zoom,
    bottom = top + h / zoom,
    coarse = coarseFor(scale),
    missing: Piece[] = []
  if (coarse) {
    const span = spanOf(coarse) / M,
      all: [u: number, v: number][] = []
    for (
      let v = Math.floor(Math.max(0, top) / span);
      v * span < Math.min(bottom, map.H);
      v++
    )
      for (
        let u = Math.floor(Math.max(map.left, left) / span);
        u * span < Math.min(right, map.right);
        u++
      )
        all.push([u, v])
    const far = ([u, v]: [number, number]) =>
      Math.hypot((u + 0.5) * span - x, (v + 0.5) * span - y)
    all.sort((a, b) => far(a) - far(b))
    for (const [u, v] of all) square(u, v, coarse, missing)
  }
  if (missing.length) painter.want(missing)

  const now = [
    x,
    y,
    zoom,
    w,
    h,
    ratio,
    squares.size,
    missing.length,
    arrived,
  ].join()
  if (now !== drawn) {
    drawn = now
    g.fillStyle = '#2a1712'
    g.fillRect(0, 0, canvas.width, canvas.height)
    const put = (
      picture: HTMLCanvasElement | HTMLImageElement,
      px: number,
      py: number,
      wide: number,
      high: number,
    ) => {
      // Whole pixels, so that there are no gaps between the squares.
      const x0 = Math.round((px - left) * scale),
        y0 = Math.round((py - top) * scale),
        x1 = Math.round((px + wide - left) * scale),
        y1 = Math.round((py + high - top) * scale)
      g.imageSmoothingEnabled = x1 - x0 < picture.width
      g.drawImage(picture, x0, y0, x1 - x0, y1 - y0)
    }
    put(painted('far/whole.webp') ?? plain, map.left, 0, map.W, map.H)
    if (scale > FAR.plain * 1.3)
      for (let v = 0; v * FAR.span < map.H; v++)
        for (let u = 0; u * FAR.span < map.W; u++) {
          const px = map.left + u * FAR.span,
            py = v * FAR.span
          if (px > right || px + FAR.span < left) continue
          if (py > bottom || py + FAR.span < top) continue
          const one = painted(farName(u, v))
          if (one) put(one, px, py, FAR.span, FAR.span)
        }
    if (coarse)
      // Until the fine ones are there, the others fill in.
      for (const one of [...squares.values()].sort(
        (a, b) =>
          +(a.coarse === coarse) - +(b.coarse === coarse) ||
          b.coarse - a.coarse,
      )) {
        const span = spanOf(one.coarse) / M,
          px = one.u * span,
          py = one.v * span
        if (px < right && px + span > left && py < bottom && py + span > top)
          put(one.picture, px, py, span, span)
      }
  }
  requestAnimationFrame(draw)
}

// ---- Moving

const metres = ({ x, y }: { x: number; y: number }) =>
  // Adding 0 turns -0 into 0.
  `x ${Math.round(x) + 0}  y ${Math.round(y) + 0}`

const called = (x: number, y: number) => map.called(x * M, y * M)
let rest: ReturnType<typeof setTimeout>

function go(next: Camera) {
  camera = inside(next, size, bounds)
  where.textContent = metres(camera)
  place()
  clearTimeout(rest)
  rest = setTimeout(settle, 400)
}

/** The map has come to rest. */
function settle() {
  const { x, y, zoom } = camera
  street.textContent = called(x, y)
  remember('viewer.town', [x, y, zoom].join())
  points.look({
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    street: street.textContent,
    metresWide: Math.round(size.w / zoom),
    metresHigh: Math.round(size.h / zoom),
  })
}

function fit() {
  size = { w: innerWidth, h: innerHeight }
  ratio = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(size.w * ratio)
  canvas.height = Math.round(size.h * ratio)
  drawn = ''
  go(camera)
}

const magnify = (by: number, px = 0, py = 0) =>
  go(zoomed(camera, by, px, py, size, bounds))

const fingers = new Map<number, { x: number; y: number }>()
let moved = 0
canvas.onpointerdown = (event) => {
  ;(document.activeElement as HTMLElement | null)?.blur()
  canvas.setPointerCapture(event.pointerId)
  if (!fingers.size) moved = 0
  else moved = Infinity
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
}
canvas.onpointermove = ({ pointerId, clientX, clientY }) => {
  const before = fingers.get(pointerId)
  if (!before) return
  const middle = () => {
      const all = [...fingers.values()],
        x = all.reduce((sum, one) => sum + one.x, 0) / all.length,
        y = all.reduce((sum, one) => sum + one.y, 0) / all.length
      return {
        x,
        y,
        apart: all[1]
          ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y)
          : 0,
      }
    },
    was = middle()
  moved += Math.hypot(clientX - before.x, clientY - before.y)
  fingers.set(pointerId, { x: clientX, y: clientY })
  if (moved < STILL) {
    fingers.set(pointerId, before)
    moved = Math.hypot(clientX - before.x, clientY - before.y)
    return
  }
  const is = middle()
  go({
    ...camera,
    x: camera.x - (is.x - was.x) / camera.zoom,
    y: camera.y - (is.y - was.y) / camera.zoom,
  })
  if (was.apart && is.apart)
    magnify(is.apart / was.apart, is.x - size.w / 2, is.y - size.h / 2)
}
canvas.onpointerup = canvas.onpointercancel = ({ pointerId, type }) => {
  const at = fingers.get(pointerId)
  fingers.delete(pointerId)
  if (!at || fingers.size || moved >= STILL || type !== 'pointerup') return
  if (Math.hypot(at.x - size.w / 2, at.y - size.h / 2) < CROSS) return keep()
  // A tap brings the spot below the cross.
  glide({
    x: camera.x + (at.x - size.w / 2) / camera.zoom,
    y: camera.y + (at.y - size.h / 2) / camera.zoom,
  })
}
canvas.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault()
    // Two fingers on a trackpad that open come as a wheel with Ctrl.
    if (event.ctrlKey || event.metaKey)
      return magnify(
        Math.exp(-event.deltaY / 100),
        event.clientX - size.w / 2,
        event.clientY - size.h / 2,
      )
    go({
      ...camera,
      x: camera.x + event.deltaX / camera.zoom,
      y: camera.y + event.deltaY / camera.zoom,
    })
  },
  { passive: false },
)
addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return
  const step = 80 / camera.zoom,
    way = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key]
  if (way) go({ ...camera, x: camera.x + way[0], y: camera.y + way[1] })
  if (event.key === '+') magnify(1.5)
  if (event.key === '-') magnify(1 / 1.5)
})
find('#nearer').onclick = () => magnify(2)
find('#further').onclick = () => magnify(0.5)

/** Moves the map to a place, quickly enough to follow. */
function glide(to: { x: number; y: number }, nearer = camera.zoom) {
  const from = camera,
    began = performance.now(),
    long = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 250
  let last = camera
  const step = (now: number) => {
    // Somebody moves the map themselves.
    if (camera !== last) return
    const t = Math.max(0, Math.min(1, (now - began) / long)),
      ease = t * (2 - t),
      by = (a: number, b: number) => a + (b - a) * ease
    go({
      x: by(from.x, to.x),
      y: by(from.y, to.y),
      zoom: by(from.zoom, nearer),
    })
    last = camera
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

const jump = find<HTMLSelectElement>('#places')
jump.append(...places.map(({ name }, i) => new Option(name, String(i))))
jump.onchange = () => {
  const to = places[Number(jump.value)]
  // Shows "Orte" again, so that the same place can be chosen once more.
  jump.value = ''
  jump.blur()
  // Across the map there is nothing to follow.
  if (Math.hypot(to.x - camera.x, to.y - camera.y) * camera.zoom > 3 * size.w)
    go(to)
  else glide(to, to.zoom)
}

// ---- The points

/** Puts the marks where their places are on the screen. */
function place() {
  for (const mark of marks.children) {
    const { x, y } = (mark as HTMLElement).dataset
    ;(mark as HTMLElement).style.transform =
      `translate(${(Number(x) - camera.x) * camera.zoom + size.w / 2}px, ` +
      `${(Number(y) - camera.y) * camera.zoom + size.h / 2}px)`
  }
}

function choose(point: Point | undefined) {
  chosen = point?.id ?? ''
  card.hidden = !point
  if (!point) return
  list.hidden = true
  open.setAttribute('aria-expanded', 'false')
  text.value = point.text
  showPoints()
}

function showPoints() {
  const all = points.list,
    now = all.find(({ id }) => id === chosen)
  open.textContent = `Punkte: ${all.length}`
  if (chosen && !now) choose(undefined)
  if (now) find('#title').textContent = `Punkt ${now.n}: ${metres(now)}`
  const mark = (at: { x: number; y: number }, name: string) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.x = String(at.x)
    button.dataset.y = String(at.y)
    button.textContent = name
    return button
  }
  marks.replaceChildren(
    ...all.map((point) => {
      const button = mark(point, String(point.n))
      button.setAttribute('aria-label', `Punkt ${point.n}`)
      button.onclick = () => choose(point)
      return button
    }),
  )
  if (hint) {
    const shown = mark(hint, hint.text || 'Claude')
    shown.className = 'hint'
    shown.title = 'Ausblenden'
    shown.onclick = () => {
      hint = undefined
      showPoints()
    }
    marks.append(shown)
  }
  place()
  list.querySelector('ol')!.replaceChildren(
    ...(all.length
      ? all.map((point) => {
          const item = document.createElement('li'),
            button = document.createElement('button'),
            name = document.createElement('strong'),
            words = document.createElement('span')
          button.type = 'button'
          name.textContent = `${point.n}: ${metres(point)}`
          words.textContent = [point.street, point.text]
            .filter(Boolean)
            .join(': ')
          button.append(name, words)
          button.onclick = () => {
            choose(point)
            glide(point)
          }
          item.append(button)
          return item
        })
      : ['Noch keine. Schieb die Karte unter das Kreuz und tippe es an.']),
  )
  state.textContent = {
    true: 'Claude kann mitlesen',
    false: 'Claude kann gerade nicht mitlesen. Bitte x und y durchsagen.',
    undefined: 'Verbindung wird aufgebaut ...',
  }[String(points.shared) as 'true' | 'false' | 'undefined']
  state.classList.toggle('apart', points.shared === false)
}

const keep = () =>
  choose(
    points.add(
      Math.round(camera.x * 10) / 10,
      Math.round(camera.y * 10) / 10,
      called(camera.x, camera.y),
    ),
  )
find('#cross').onclick = find('#keep').onclick = keep
let writes: ReturnType<typeof setTimeout>
text.oninput = () => {
  clearTimeout(writes)
  const id = chosen
  writes = setTimeout(() => points.say(id, text.value.trim()), 400)
}
text.onchange = () => {
  clearTimeout(writes)
  points.say(chosen, text.value.trim())
}
card.onsubmit = (event) => {
  event.preventDefault()
  text.blur()
  choose(undefined)
}
find('#remove').onclick = () => {
  clearTimeout(writes)
  points.remove(chosen)
}
open.onclick = () => {
  choose(undefined)
  list.hidden = !list.hidden
  open.setAttribute('aria-expanded', String(!list.hidden))
}

addEventListener('resize', fit)
fit()
showPoints()
requestAnimationFrame(draw)
void points
  .connect((shown) => {
    hint = shown
    showPoints()
    glide(shown, Math.max(camera.zoom, 6))
  })
  .then(settle)
document.body.dataset.ready = 'true'
