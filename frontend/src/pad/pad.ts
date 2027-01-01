import { held } from '../controls'
import { actionIcon } from '../map/action-icons'
import type { Action } from '../map/hud'

/** The buttons of the controller. */
export type Button = 'A' | 'B' | 'L1' | 'L2' | 'R1' | 'R2'

/** How far the knob goes, in pixels of the page. */
const REACH = 42
/** A push shorter than this part of it does not count. */
const DEAD = 0.18

export interface Pad {
  /** What the buttons do now; with pedals R1 and R2 drive. */
  offer(list: readonly Action[], pedals: boolean): void
  remove(): void
}

const button = (name: Button) =>
  `<button type="button" class="pad-${name.toLowerCase()}" data-button="${name}" aria-disabled="true"><i></i><b>${name}</b><span></span></button>`

/** The floating controller. The style sheet shows it on touch screens only. */
export function createPad(parent: HTMLElement): Pad {
  const root = document.createElement('div')
  root.className = 'pad'
  root.innerHTML = `
    <div class="pad-side pad-left">
      <div class="pad-shoulder">${button('L1')}${button('L2')}</div>
      <div class="pad-stick"><i></i></div>
    </div>
    <div class="pad-side pad-right">
      <div class="pad-shoulder">${button('R1')}${button('R2')}</div>
      <div class="pad-face">${button('A')}${button('B')}</div>
    </div>`
  const stick = root.querySelector<HTMLElement>('.pad-stick')!,
    knob = stick.querySelector('i')!,
    buttons = [...root.querySelectorAll<HTMLButtonElement>('button')],
    runs = new Map<string, () => void>()
  let finger: number | null = null

  const push = (x: number, y: number) => {
    const far = Math.hypot(x, y),
      most = Math.max(1, far)
    held.x = far < DEAD ? 0 : x / most
    held.y = far < DEAD ? 0 : y / most
    knob.style.transform = `translate(${(x / most) * REACH}px, ${(y / most) * REACH}px)`
  }
  const steer = (event: PointerEvent) => {
    if (event.pointerId !== finger) return
    const { left, top, width, height } = stick.getBoundingClientRect()
    push(
      (event.clientX - left - width / 2) / REACH,
      (event.clientY - top - height / 2) / REACH,
    )
  }
  const letGo = (event: PointerEvent) => {
    if (event.pointerId !== finger) return
    finger = null
    push(0, 0)
  }
  stick.addEventListener('pointerdown', (event) => {
    if (finger !== null) return
    finger = event.pointerId
    stick.setPointerCapture(finger)
    steer(event)
  })
  stick.addEventListener('pointermove', steer)
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    stick.addEventListener(type, (event) => letGo(event as PointerEvent))

  const pedal = (name: string, down: boolean) => {
    if (name === 'R2') held.gas = down
    if (name === 'R1') held.brake = down
    if (name === 'L2') held.use = down
    if (name === 'A') held.a = down
  }
  for (const b of buttons) {
    const name = b.dataset.button!
    b.addEventListener('pointerdown', (event) => {
      b.setPointerCapture(event.pointerId)
      b.classList.add('pad-down')
      pedal(name, true)
      runs.get(name)?.()
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(type, () => {
        b.classList.remove('pad-down')
        pedal(name, false)
      })
    // A screen reader clicks without a finger.
    b.addEventListener('click', (event) => {
      if (!event.detail) runs.get(name)?.()
      b.blur()
    })
  }
  // Keeps the page from zooming and selecting; the pointer events still come.
  for (const type of ['touchstart', 'touchend', 'contextmenu'])
    root.addEventListener(type, (event) => event.preventDefault(), {
      passive: false,
    })
  // Touches here are not for the game below.
  for (const type of ['mousedown', 'pointerdown', 'touchstart'])
    root.addEventListener(type, (event) => event.stopPropagation())

  /** Whoever leaves the page may lift the fingers unseen. */
  const release = () => {
    finger = null
    push(0, 0)
    held.gas = held.brake = held.use = held.a = false
    for (const b of buttons) b.classList.remove('pad-down')
  }
  addEventListener('blur', release)
  document.addEventListener('visibilitychange', release)
  parent.append(root)

  return {
    offer(list, pedals) {
      const labels = new Map<string, string>(
        pedals
          ? [
              ['R1', 'Bremse'],
              ['R2', 'Gas'],
            ]
          : [],
      )
      runs.clear()
      for (const { button, label, run } of list) {
        labels.set(button, label)
        runs.set(button, run)
      }
      for (const b of buttons) {
        const name = b.dataset.button!,
          label = labels.get(name) ?? '',
          text = b.querySelector('span')!
        if (text.textContent === label) continue
        text.textContent = label
        b.querySelector('i')!.dataset.icon = actionIcon(label)
        b.setAttribute('aria-disabled', String(!label))
      }
    },
    remove() {
      release()
      removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', release)
      root.remove()
    },
  }
}
