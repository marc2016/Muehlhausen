import { M } from '../map/map'
import { recall, remember } from '../storage'
import type { Part } from './menu'

const KEPT = 'coordinates'
/** A tap is at most so many milliseconds long and moves so many pixels of the page. */
const TAP = { time: 400, way: 10 }

export interface Spot {
  x: number
  y: number
}

interface View extends Spot {
  w: number
  h: number
}

/** What was pressed: for how long, how far it moved and where on the screen, from 0 to 1. */
export interface Press {
  time: number
  way: number
  u: number
  v: number
}

/** The place that was tapped, in units, or nothing if the finger steered or dragged. */
export const tapped = (
  { time, way, u, v }: Press,
  view: View,
): Spot | undefined =>
  time <= TAP.time && way <= TAP.way
    ? { x: view.x + u * view.w, y: view.y + v * view.h }
    : undefined

/** Whole metres as in world.json, short enough to read out. */
export const metresText = ({ x, y }: Spot) => {
  // Adding 0 turns -0 into 0.
  const whole = (units: number) => Math.round(units / M) + 0
  return `x ${whole(x)}  y ${whole(y)}`
}

/** Shows admins where the character is, or a spot that they tapped. */
export class Coordinates {
  /** Turns the display on and off in the menu for admins. */
  readonly part: Part
  private readonly plate = document.createElement('button')
  private readonly ring = document.createElement('div')
  private meant?: Spot
  private readonly called: (x: number, y: number) => string

  /** `shown`: Is it open until an admin decides otherwise? */
  constructor(
    hud: Element,
    shown: boolean,
    called: (x: number, y: number) => string,
  ) {
    this.called = called
    const { plate, ring } = this
    plate.type = 'button'
    plate.className = 'coordinates'
    plate.innerHTML = '<b></b><span></span>'
    plate.onclick = () => {
      this.forget()
      plate.blur()
    }
    ring.className = 'coordinates-ring'
    ring.hidden = true
    const open = () => {
      hud.append(plate)
      // Above the picture and below everything that is written on it.
      document.getElementById('game')!.after(ring)
    }
    if (shown ? recall(KEPT) !== '' : recall(KEPT)) open()
    this.part = () => {
      const section = document.createElement('section')
      section.innerHTML = `
        <h2>Koordinaten</h2>
        <p>Zeigt, wo deine Figur steht. Tippe auf eine Stelle im Dorf, um ihre Koordinaten zu sehen.</p>
        <button type="button"></button>`
      const button = section.querySelector('button')!
      const label = () => {
        button.dataset.icon = plate.isConnected ? 'hidden' : 'eye'
        button.textContent = plate.isConnected ? 'Ausblenden' : 'Anzeigen'
      }
      label()
      button.onclick = () => {
        remember(KEPT, plate.isConnected ? '' : 'open')
        if (plate.isConnected) this.remove()
        else open()
        label()
      }
      return section
    }
  }

  tap(press: Press, view: View) {
    if (this.plate.isConnected) this.meant = tapped(press, view) ?? this.meant
  }

  /** Forgets the spot that was tapped. */
  readonly forget = () => {
    this.meant = undefined
    this.ring.hidden = true
  }

  /** `away`: The view is not at the character, so its middle is marked. */
  update(at: Spot, view: View, away: boolean) {
    const { plate, ring } = this
    if (!plate.isConnected) return
    const seen = ({ x, y }: Spot) =>
      x >= view.x && x <= view.x + view.w && y >= view.y && y <= view.y + view.h
    if (this.meant && !seen(this.meant)) this.forget()
    const { meant } = this,
      spot = meant ?? at,
      text = metresText(spot),
      kind = meant ? 'Angetippt' : away ? 'Bildmitte' : 'Figur',
      [where, what] = plate.children
    ring.hidden = !meant && !away
    ring.classList.toggle('coordinates-aim', !meant)
    if (!ring.hidden) {
      ring.style.left = `${((spot.x - view.x) / view.w) * 100}%`
      ring.style.top = `${((spot.y - view.y) / view.h) * 100}%`
    }
    if (where.textContent === text && plate.dataset.kind === kind) return
    plate.dataset.kind = kind
    where.textContent = text
    what.textContent = `${kind}: ${this.called(spot.x, spot.y)}`
  }

  remove() {
    this.forget()
    this.plate.remove()
    this.ring.remove()
  }
}
