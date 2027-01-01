import { type GameMap, M } from './map'
import {
  drawFriends,
  drawSigns,
  mark,
  picture,
  SCALE,
  type Shows,
  trace,
} from './minimap'
import { onPhone } from '../phone/case'
import { type MapLayer, LAYERS } from '../navigation/filter'
import type { Place } from '../navigation/places'
import { fits, type Obstacles } from './player'

/** Nobody lands further than this many units from the place they chose. */
const REACH = 60 * M

/** A place on the map, in units. */
interface Spot {
  x: number
  y: number
}

/** The free place nearest to a point, or null if there is none around. */
export function landing(map: Obstacles, { x, y }: Spot): Spot | null {
  for (let r = 0; r <= REACH; r += 4) {
    const n = Math.max(1, Math.round((r * 2 * Math.PI) / 4))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI,
        spot = {
          x: Math.round(x + Math.cos(a) * r),
          y: Math.round(y + Math.sin(a) * r),
        }
      if (fits(map, spot.x, spot.y)) return spot
    }
  }
  return null
}

/** What the player has chosen on the map; a vehicle or a friend has a number. */
interface Chosen extends Spot {
  name: string
  id?: unknown
}

/** The friends on the map, who can be chosen like a place. */
const friends = ({ signs }: Shows) =>
  signs.flatMap(({ kind, name, id, x, y }): Chosen[] =>
    kind === 'friend' ? [{ name: name!, id, x, y }] : [],
  )

/** Leads the player to places. */
export interface Guide {
  /** The name of the place to which the player is led now. */
  to(): string | null
  /** The number of a vehicle or a friend tells that the goal can move. */
  start(name: string, spot: Spot, id?: unknown): void
  stop(): void
  /** All points of interest, also while the maps do not show them. */
  places(): readonly Chosen[]
  /** What the maps show, and how to change it. */
  layers(): Set<MapLayer>
  setLayer(name: MapLayer, shown: boolean): void
}

/** What a place is chosen for, if not to be led there. */
export interface Ask {
  text: string
  button: string
  done(name: string, spot: Spot): void
  /** Nothing but these places can be chosen, and nothing else is on the map. */
  only?: {
    /** What the list of them is called. */
    search: string
    places: readonly Place[]
    way: readonly Spot[]
    /** The name of the one that was chosen before. */
    chosen: string | null
  }
  /** What the player can do without choosing a place. */
  otherwise?: { label: string; icon: string; run(): void }
}

/** The one of these places that is nearest to a spot. */
export const closest = <T extends Spot>(places: readonly T[], at: Spot) =>
  places.reduce<T | null>(
    (a, b) =>
      a &&
      Math.hypot(a.x - at.x, a.y - at.y) <= Math.hypot(b.x - at.x, b.y - at.y)
        ? a
        : b,
    null,
  )

/** Such screens show more of the map than fits on the phone of the player. */
const LARGE = '(min-width: 900px) and (min-height: 600px)'
/** A place that was touched so many pixels away is meant. */
const TOUCH = 14
/** From so many pixels on, the mouse moves the map and chooses nothing. */
const DRAG = 4
/** What can be chosen from the list besides the points of interest. */
const OWN = { goal: 'Ziel des Botengangs', camp: 'Mein Zelt' }

const icon = (path: string) =>
  `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="${path}"/></svg>`

/** Opens the map of the whole village with the button of the mini map. */
export class VillageMap {
  private readonly button: HTMLButtonElement
  private readonly map: () => GameMap
  private readonly here: () => Spot
  private readonly shows: () => Shows
  private readonly guide: Guide
  private sheet?: HTMLElement
  /** Puts the phone with the map away. */
  private leave?: () => void
  /** Draws what is on the open map again. */
  private show?: () => void
  private shown = ''
  private asks?: Ask
  /** Takes an admin to the chosen place at once. */
  go?: (x: number, y: number) => void

  constructor(
    button: HTMLButtonElement,
    map: () => GameMap,
    here: () => Spot,
    shows: () => Shows,
    guide: Guide,
  ) {
    this.button = button
    this.map = map
    this.here = here
    this.shows = shows
    this.guide = guide
    button.onclick = () => {
      // Otherwise the space bar would open it again later.
      button.blur()
      this.unfold()
    }
    addEventListener('resize', this.resize)
  }

  /**
   * Lets the player choose a place for something else than to be led there. Returns a
   * function that closes the map if it still asks this.
   */
  pick(asks: Ask) {
    this.unfold(asks)
    return () => {
      if (this.asks === asks) this.close()
    }
  }

  private unfold(asks?: Ask) {
    this.close()
    this.asks = asks
    this.sheet = this.open(this.map(), this.here)
    if (matchMedia(LARGE).matches) {
      document.body.append(this.sheet)
      this.sheet.querySelector<HTMLElement>('.village-close')!.focus()
    } else {
      this.sheet.removeAttribute('role')
      this.leave = onPhone('Karte', this.sheet, () => {
        this.leave = undefined
        this.close()
      })
    }
    this.show!()
  }

  remove() {
    this.close()
    removeEventListener('resize', this.resize)
    this.button.onclick = null
  }

  /** Call it often: other players move on while the map is open. */
  refresh() {
    if (this.show && this.now() !== this.shown) this.show()
  }

  /** Changes with everything on the map, also when the player is driven on. */
  private now() {
    const { x, y } = this.here(),
      pixel = M * SCALE
    return `${trace(this.shows())};${Math.floor(x / pixel)},${Math.floor(y / pixel)}`
  }

  private readonly resize = () => this.show?.()

  private readonly close = () => {
    // The phone calls this again once it is away.
    if (this.leave) return this.leave()
    this.sheet?.remove()
    this.sheet = this.show = this.asks = undefined
  }

  private open(map: GameMap, here: () => Spot) {
    const { asks, guide } = this,
      { only, otherwise } = asks ?? {},
      go = asks ? undefined : this.go,
      own = this.shows().signs.flatMap(({ kind, x, y }): Chosen[] =>
        kind === 'goal' || kind === 'camp' ? [{ name: OWN[kind], x, y }] : [],
      ),
      named: readonly Chosen[] = only?.places ?? [...own, ...guide.places()]
    const sheet = document.createElement('section')
    sheet.className = 'village'
    sheet.setAttribute('role', 'dialog')
    sheet.setAttribute('aria-label', 'Karte von Mühlhausen')
    sheet.innerHTML = `
      <div class="village-map"><canvas></canvas></div>
      <div class="village-layers" role="group" aria-label="Auf der Karte zeigen" hidden></div>
      <div class="village-bar">
        <div>
          <select aria-label="Ort aussuchen"><option value="">Ort suchen</option></select>
          <button type="button" class="village-size" aria-pressed="false" data-icon="whole">Ganzes Dorf</button>
          <button type="button" class="village-filter" aria-label="Filter" aria-expanded="false">${icon('M1 2h10v2H9v2H7v5H5V6H3V4H1z')}</button>
          <button type="button" class="village-close" aria-label="Schließen">${icon('M1 1h2v1h1v1h1v1h2V3h1V2h1V1h2v2h-1v1H9v1H8v2h1v1h1v1h1v2H9v-1H8V9H7V8H5v1H4v1H3v1H1V9h1V8h1V7h1V5H3V4H2V3H1z')}</button>
        </div>
        <div class="village-do">
          <p role="status"></p>
          <button type="button" class="village-jump" hidden data-icon="up">Springen</button>
          <button type="button" class="village-lead" hidden></button>
        </div>
      </div>`
    const get = <T extends HTMLElement>(selector: string) =>
        sheet.querySelector<T>(selector)!,
      // The village itself, and above it, sharp at any size, what is marked on it.
      ground = picture(map),
      canvas = get<HTMLCanvasElement>('canvas'),
      c = canvas.getContext('2d')!,
      text = get('p'),
      list = get<HTMLSelectElement>('select'),
      lead = get('.village-lead'),
      jump = get('.village-jump')
    const frame = get('.village-map'),
      size = get('.village-size')
    frame.prepend(ground)
    list.append(...named.map(({ name }, i) => new Option(name, String(i))))
    let spot: Chosen | null =
      named.find(({ name }) => name === only?.chosen) ?? null
    if (only) {
      list.setAttribute('aria-label', only.search)
      list.options[0].text = only.search
      if (spot) list.value = String(named.indexOf(spot))
    }
    if (otherwise) {
      jump.textContent = otherwise.label
      jump.dataset.icon = otherwise.icon
    }
    const filter = get('.village-filter'),
      choices = get('.village-layers')
    filter.hidden = !!only
    filter.onclick = () => {
      choices.hidden = !choices.hidden
      filter.setAttribute('aria-expanded', String(!choices.hidden))
    }
    choices.append(
      ...(Object.keys(LAYERS) as MapLayer[]).map((name) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.setAttribute('role', 'switch')
        b.dataset.icon = LAYERS[name][2]
        const label = document.createElement('span')
        label.textContent = LAYERS[name][0]
        b.append(label)
        b.setAttribute('aria-checked', String(guide.layers().has(name)))
        b.onclick = () => {
          const shown = !guide.layers().has(name)
          guide.setLayer(name, shown)
          b.setAttribute('aria-checked', String(shown))
        }
        return b
      }),
    )
    const show = () => {
      const all = this.shows(),
        shows: Shows = only ? { signs: [], rides: [], ...only } : all,
        w = ground.clientWidth,
        h = ground.clientHeight,
        scale = w / ground.width
      this.shown = this.now()
      // The mark stays with a vehicle that drives on, or a friend.
      const moved = [...friends(shows), ...shows.rides].find(
        ({ id }) => spot && id === spot.id,
      )
      if (spot && moved) Object.assign(spot, { x: moved.x, y: moved.y })
      else if (spot?.id !== undefined) spot = null
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        // On large screens it is higher than its frame.
        canvas.style.height = `${h}px`
      } else c.clearRect(0, 0, w, h)
      // The chosen place has the arrow until the player decides.
      const signs = spot
        ? [
            ...shows.signs.filter(({ kind }) => kind !== 'aim'),
            { kind: 'aim' as const, x: spot.x, y: spot.y },
          ]
        : shows.signs
      const { x, y } = here(),
        unit = (M * SCALE) / scale,
        left = Math.floor((map.left / SCALE) * scale)
      drawSigns(c, { ...shows, signs }, { left, top: 0, w, h, scale })
      mark(c, Math.floor(x / unit) - left, Math.floor(y / unit))
      drawFriends(c, signs, { left, top: 0, w, h, scale })
      text.textContent = spot
        ? spot.name
        : asks
          ? asks.text
          : guide.to()
            ? `Ziel: ${guide.to()}`
            : 'Wohin? Karte antippen'
      lead.dataset.icon = spot ? 'pin' : 'cross'
      lead.textContent = spot ? (asks?.button ?? 'Hinführen') : 'Beenden'
      lead.hidden = !spot && (!!asks || !guide.to())
      jump.hidden = !otherwise && (!go || !spot)
    }
    const aim = (event: MouseEvent) => {
      const box = canvas.getBoundingClientRect(),
        u = (event.clientX - box.left) / box.width,
        v = (event.clientY - box.top) / box.height
      spot = null
      if (u >= 0 && v >= 0 && u < 1 && v < 1) {
        const at = { x: (map.left + u * map.W) * M, y: v * map.H * M },
          name = map.street(at.x, at.y) || 'Punkt auf der Karte',
          far = (p: Spot) =>
            (Math.hypot(p.x - at.x, p.y - at.y) / (map.W * M)) * box.width,
          shows = this.shows(),
          { places, rides } = shows,
          near = [
            ...friends(shows),
            ...own,
            ...places,
            ...rides.map((ride): Chosen => ({
              ...ride,
              name: LAYERS[ride.kind][1],
            })),
          ].reduce<Chosen | null>(
            (a, b) => (far(b) < (a ? far(a) : TOUCH) ? b : a),
            null,
          )
        spot = only ? closest(only.places, at) : (near ?? { ...at, name })
      }
      list.value = spot ? String(named.indexOf(spot)) : ''
      if (list.selectedIndex < 0) list.value = ''
      show()
    }
    // On large screens only a part of the map is in its frame.
    const part = () => frame.scrollHeight > frame.clientHeight + 1,
      reveal = ({ y }: Spot) => {
        frame.scrollTop =
          (y / (map.H * M)) * ground.clientHeight - frame.clientHeight / 2
      }
    let drag: { y: number; top: number; far: boolean } | null = null
    // The name of the street follows a finger that slides over the whole map.
    canvas.onpointerdown = (event) => {
      drag = { y: event.clientY, top: frame.scrollTop, far: false }
      // The browser itself moves the map with a finger.
      if (part() && event.pointerType !== 'mouse') return
      canvas.setPointerCapture(event.pointerId)
      if (!part()) aim(event)
    }
    canvas.onpointermove = (event) => {
      if (!canvas.hasPointerCapture(event.pointerId)) return
      if (!part()) return aim(event)
      if (!drag) return
      drag.far ||= Math.abs(event.clientY - drag.y) > DRAG
      if (drag.far) frame.scrollTop = drag.top + drag.y - event.clientY
    }
    canvas.onclick = (event) => {
      if (part() && !drag?.far) aim(event)
    }
    size.onclick = () => {
      const whole = sheet.classList.toggle('village-whole')
      size.setAttribute('aria-pressed', String(whole))
      show()
      reveal(spot ?? here())
    }
    list.onchange = () => {
      spot = named[Number(list.value || -1)] ?? null
      show()
      if (spot) reveal(spot)
    }
    lead.onclick = () => {
      const chosen = spot
      if (!asks && chosen) guide.start(chosen.name, chosen, chosen.id)
      else if (!asks) guide.stop()
      this.close()
      if (asks && chosen) asks.done(chosen.name, chosen)
    }
    jump.onclick = () => {
      if (otherwise) {
        this.close()
        return otherwise.run()
      }
      const free = spot && landing(map, spot)
      if (!free) return
      this.close()
      go!(free.x, free.y)
    }
    get('.village-close').onclick = this.close
    // Keys and touches are not for the game below.
    for (const type of ['keydown', 'mousedown', 'pointerdown', 'touchstart'])
      sheet.addEventListener(type, (event) => {
        event.stopPropagation()
        if ((event as KeyboardEvent).key === 'Escape') this.close()
      })
    this.show = show
    // Once it is on the page.
    requestAnimationFrame(() => reveal(here()))
    return sheet
  }
}
