import type { Input } from 'phaser'

import { type Keys, pressed } from '../controls'
import { showKey } from '../map/action-keys'
import { putAway } from '../phone/case'
import type { Part } from './menu'

/** The arrow keys take so many seconds across the longer side of the view. */
const ACROSS = 1.2
/** The view is centred so far above the feet of the character, in units. */
export const RISE = 12
/** All that is left of the keyboard: moving, zooming, notes and getting around the page. */
const ALLOWED = /^(Arrow.*|[wasdb+=-]|Tab|Enter|Shift)$/i

interface Size {
  w: number
  h: number
}

/** The whole map, which may begin left of its origin. */
interface Whole {
  left: number
  right: number
  h: number
}

/** The place nearest to this one from which nothing beyond the map is in view. */
export function inside(x: number, y: number, view: Size, map: Whole) {
  const at = (middle: number, seen: number, least: number, most: number) =>
    Math.max(least + seen / 2, Math.min(most - seen / 2, middle))
  return {
    x: at(x, view.w, map.left, map.right),
    y: at(y - RISE, view.h, 0, map.h) + RISE,
  }
}

/** Lets an admin move the view over the map while the character stays. */
export class LookAround {
  x: number
  y: number
  private readonly button = document.createElement('button')
  private readonly end: () => void
  /** The fingers in the frame before, and the point between them. */
  private last = { count: 0, x: 0, y: 0 }

  constructor(hud: Element, from: { x: number; y: number }, end: () => void) {
    this.x = from.x
    this.y = from.y
    this.end = end
    const { button } = this
    button.type = 'button'
    button.className = 'hud-back'
    button.dataset.icon = 'person'
    button.textContent = 'Zurück zur Figur'
    showKey(button, 'Escape')
    button.onclick = end
    hud.append(button)
    document.body.classList.add('looking')
    addEventListener('keydown', this.key, true)
  }

  remove() {
    this.button.remove()
    document.body.classList.remove('looking', 'dragging')
    removeEventListener('keydown', this.key, true)
  }

  /** `scale` is how many pixels of the screen one unit takes. */
  update(
    input: Input.InputPlugin,
    keys: Keys,
    seconds: number,
    scale: number,
    view: Size,
    map: Whole,
  ) {
    const fingers = [input.mousePointer, input.pointer1, input.pointer2].filter(
        (p) => p?.isDown && p.downElement === input.manager.canvas,
      ),
      count = fingers.length,
      middle = (of: 'x' | 'y') =>
        fingers.reduce((sum, p) => sum + p[of], 0) / Math.max(1, count),
      now = { count, x: middle('x'), y: middle('y') },
      // A slow frame may see a finger only after it has moved.
      last =
        count === 1 && !this.last.count
          ? { count, x: fingers[0].downX, y: fingers[0].downY }
          : this.last
    // Another finger moves the point between them, but not the map.
    const dragged = count > 0 && count === last.count,
      [right, down] = pressed(keys),
      way = (Math.max(view.w, view.h) / ACROSS) * seconds
    this.last = now
    // Phaser loses a finger that slides over a button or the mini map.
    document.body.classList.toggle('dragging', count > 0)
    Object.assign(
      this,
      inside(
        this.x + right * way - (dragged ? (now.x - last.x) / scale : 0),
        this.y + down * way - (dragged ? (now.y - last.y) / scale : 0),
        view,
        map,
      ),
    )
  }

  /** The keys of the character do nothing meanwhile; those in dialogs do. */
  private readonly key = (event: KeyboardEvent) => {
    const { target, key } = event
    if (target instanceof Element && target.closest('[role=dialog]')) return
    if (key === 'Escape') this.end()
    if (!ALLOWED.test(key)) event.stopImmediatePropagation()
  }
}

/** Begins to look around from the menu for admins. */
export const lookPart =
  (begin: () => void): Part =>
  () => {
    const part = document.createElement('section')
    part.innerHTML = `
      <h2>Umblick</h2>
      <p>Die ganze Karte ansehen, ohne zu laufen. Deine Figur bleibt stehen.</p>
      <button type="button" data-icon="eye">Umsehen</button>`
    part.querySelector('button')!.onclick = () => {
      putAway()
      begin()
    }
    return part
  }
