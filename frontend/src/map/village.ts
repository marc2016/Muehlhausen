import { type GameMap, M } from './map'
import { drawSigns, mark, picture, SCALE, type Shows, trace } from './minimap'
import { fits } from './player'

/** Nobody lands further than this many units from the place they chose. */
const REACH = 60 * M

/** A place on the map, in units. */
interface Spot {
  x: number
  y: number
}

/** The free place nearest to a point, or null if there is none around. */
export function landing(map: GameMap, { x, y }: Spot): Spot | null {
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

/** Leads the player to places. */
export interface Guide {
  /** The name of the place to which the player is led now. */
  to(): string | null
  start(name: string, spot: Spot): void
  stop(): void
}

/** A place that was touched so many pixels away is meant. */
const TOUCH = 14
/** What can be chosen from the list besides the points of interest. */
const OWN = { goal: 'Ziel des Botengangs', camp: 'Mein Zelt' }

/** Opens the map of the whole village with the button of the mini map. */
export class VillageMap {
  private readonly button: HTMLButtonElement
  private readonly shows: () => Shows
  private readonly guide: Guide
  private sheet?: HTMLElement
  /** Draws what is on the open map again. */
  private show?: () => void
  private shown = ''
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
    this.shows = shows
    this.guide = guide
    button.onclick = () => {
      // Otherwise the space bar would open it again later.
      button.blur()
      this.close()
      this.sheet = this.open(map(), here)
      document.body.append(this.sheet)
      this.show!()
      this.sheet.querySelector<HTMLElement>('.village-close')!.focus()
    }
    addEventListener('resize', this.resize)
  }

  remove() {
    this.close()
    removeEventListener('resize', this.resize)
    this.button.onclick = null
  }

  /** Call it often: other players move on while the map is open. */
  refresh() {
    if (this.show && trace(this.shows()) !== this.shown) this.show()
  }

  private readonly resize = () => this.show?.()

  private readonly close = () => {
    this.sheet?.remove()
    this.sheet = this.show = undefined
  }

  private open(map: GameMap, here: () => Spot) {
    const { go, guide } = this,
      { places, signs } = this.shows(),
      named: (Spot & { name: string })[] = [
        ...signs.flatMap(({ kind, x, y }) =>
          kind === 'goal' || kind === 'camp' ? [{ name: OWN[kind], x, y }] : [],
        ),
        ...places,
      ]
    const sheet = document.createElement('section')
    sheet.className = 'village'
    sheet.setAttribute('role', 'dialog')
    sheet.setAttribute('aria-label', 'Karte von Mühlhausen')
    sheet.innerHTML = `
      <div class="village-map"><canvas></canvas></div>
      <div class="village-bar">
        <div>
          <select aria-label="Ort aussuchen"><option value="">Ort suchen</option></select>
          <button type="button" class="village-close">Schließen</button>
        </div>
        <div>
          <p role="status"></p>
          <button type="button" class="village-jump" hidden>Springen</button>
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
    get('.village-map').prepend(ground)
    list.append(...named.map(({ name }, i) => new Option(name, String(i))))
    let spot: (Spot & { name: string }) | null = null
    const show = () => {
      const shows = this.shows(),
        w = ground.clientWidth,
        h = ground.clientHeight,
        scale = w / ground.width
      this.shown = trace(shows)
      canvas.width = w
      canvas.height = h
      // The chosen place has the arrow until the player decides.
      const signs = spot
        ? [
            ...shows.signs.filter(({ kind }) => kind !== 'aim'),
            { kind: 'aim' as const, x: spot.x, y: spot.y },
          ]
        : shows.signs
      const { x, y } = here(),
        unit = (M * SCALE) / scale
      drawSigns(c, { ...shows, signs }, { left: 0, top: 0, w, h, scale })
      mark(c, Math.floor(x / unit), Math.floor(y / unit))
      text.textContent = spot
        ? spot.name
        : guide.to()
          ? `Ziel: ${guide.to()}`
          : 'Wohin? Karte antippen'
      lead.textContent = spot ? 'Hinführen' : 'Beenden'
      lead.hidden = !spot && !guide.to()
      jump.hidden = !go || !spot
    }
    const aim = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect(),
        u = (event.clientX - box.left) / box.width,
        v = (event.clientY - box.top) / box.height
      spot = null
      if (u >= 0 && v >= 0 && u < 1 && v < 1) {
        const at = { x: u * map.W * M, y: v * map.H * M },
          far = (p: Spot) =>
            (Math.hypot(p.x - at.x, p.y - at.y) / (map.W * M)) * box.width,
          near = named.reduce<(typeof named)[number] | null>(
            (a, b) => (far(b) < (a ? far(a) : TOUCH) ? b : a),
            null,
          )
        spot = near ?? {
          ...at,
          name: map.street(at.x, at.y) || 'Punkt auf der Karte',
        }
      }
      list.value = spot ? String(named.indexOf(spot)) : ''
      if (list.selectedIndex < 0) list.value = ''
      show()
    }
    // The name of the street follows a finger that slides over the map.
    canvas.onpointerdown = (event) => {
      canvas.setPointerCapture(event.pointerId)
      aim(event)
    }
    canvas.onpointermove = (event) => {
      if (canvas.hasPointerCapture(event.pointerId)) aim(event)
    }
    list.onchange = () => {
      spot = named[Number(list.value || -1)] ?? null
      show()
    }
    lead.onclick = () => {
      if (spot) guide.start(spot.name, spot)
      else guide.stop()
      this.close()
    }
    jump.onclick = () => {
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
    return sheet
  }
}
