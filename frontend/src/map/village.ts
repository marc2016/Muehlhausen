import { type GameMap, M } from './map'
import { drawSigns, mark, picture, SCALE, type Sign, trace } from './minimap'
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

/** Opens the map of the whole village with the button of the mini map. */
export class VillageMap {
  private readonly button: HTMLButtonElement
  private readonly signs: () => readonly Sign[]
  private sheet?: HTMLElement
  /** Draws the open map again, and the signs it shows. */
  private show?: () => void
  private shown = ''
  /** Takes an admin to the chosen place; others only look at the map. */
  go?: (x: number, y: number) => void

  constructor(
    button: HTMLButtonElement,
    map: () => GameMap,
    here: () => Spot,
    signs: () => readonly Sign[],
  ) {
    this.button = button
    this.signs = signs
    button.onclick = () => {
      // Otherwise the space bar would open it again later.
      button.blur()
      this.close()
      this.sheet = this.open(map(), here())
      document.body.append(this.sheet)
      this.sheet.querySelector('button')!.focus()
    }
  }

  remove() {
    this.close()
    this.button.onclick = null
  }

  /** Call it often: other players move on while the map is open. */
  refresh() {
    if (this.show && trace(this.signs()) !== this.shown) this.show()
  }

  private readonly close = () => {
    this.sheet?.remove()
    this.sheet = this.show = undefined
  }

  private open(map: GameMap, here: Spot) {
    const { go } = this
    const sheet = document.createElement('section')
    sheet.className = 'village'
    sheet.setAttribute('role', 'dialog')
    sheet.setAttribute('aria-label', 'Karte von Mühlhausen')
    sheet.innerHTML = `
      <div>
        <strong>${go ? 'Wohin?' : 'Dorfkarte'}</strong>
        <p role="status"></p>
        <button type="button">Schließen</button>
      </div>`
    const canvas = picture(map),
      c = canvas.getContext('2d')!,
      plain = c.getImageData(0, 0, canvas.width, canvas.height),
      text = sheet.querySelector('p')!,
      unit = SCALE * M,
      dot = ({ x, y }: Spot, colour?: string) =>
        mark(c, Math.floor(x / unit), Math.floor(y / unit), colour)
    let spot: Spot | null = null
    const show = () => {
      const signs = this.signs()
      this.shown = trace(signs)
      c.putImageData(plain, 0, 0)
      drawSigns(c, signs, {
        left: 0,
        top: 0,
        w: canvas.width,
        h: canvas.height,
      })
      dot(here)
      if (spot) dot(spot, '#2456c8')
      text.textContent = spot
        ? map.street(spot.x, spot.y) || 'Mühlhausen'
        : go
          ? 'Stelle antippen'
          : 'Du bist beim roten Punkt'
    }
    const aim = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect(),
        u = (event.clientX - box.left) / box.width,
        v = (event.clientY - box.top) / box.height
      spot =
        u >= 0 && v >= 0 && u < 1 && v < 1
          ? { x: u * map.W * M, y: v * map.H * M }
          : null
      if (go && spot) spot = landing(map, spot)
      show()
    }
    // The name of the street follows a finger that slides over the map.
    canvas.onpointerdown = (event) => {
      canvas.setPointerCapture(event.pointerId)
      aim(event)
    }
    canvas.onpointermove = aim
    if (go) {
      canvas.onpointercancel = () => {
        spot = null
        show()
      }
      // Letting go decides.
      canvas.onpointerup = (event) => {
        aim(event)
        if (!spot) return
        this.close()
        go(spot.x, spot.y)
      }
    }
    sheet.querySelector('button')!.onclick = this.close
    // Keys and touches are not for the game below.
    for (const type of ['keydown', 'mousedown', 'pointerdown', 'touchstart'])
      sheet.addEventListener(type, (event) => {
        event.stopPropagation()
        if ((event as KeyboardEvent).key === 'Escape') this.close()
      })
    sheet.prepend(canvas)
    this.show = show
    show()
    return sheet
  }
}
