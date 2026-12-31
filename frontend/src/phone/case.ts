/** The phone in the hand of the player, with one app or all of them on its screen. */

export const icon = (path: string) =>
  `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="${path}"/></svg>`
const BACK =
  'M7 1h2v2H8v1H7v1H6v2h1v1h1v1h1v2H7v-1H6V9H5V8H4V7H3V5h1V4h1V3h1V2h1z'
const CROSS =
  'M1 1h2v1h1v1h1v1h2V3h1V2h1V1h2v2h-1v1H9v1H8v2h1v1h1v1h1v2H9v-1H8V9H7V8H5v1H4v1H3v1H1V9h1V8h1V7h1V5H3V4H2V3H1z'
/** When less than this part of the page is left, the keyboard is open. */
const TYPING = 0.75

interface Shown {
  over: HTMLElement
  /** Tells the app that it is no longer on the screen. */
  gone(): void
}
let shown: Shown | undefined
/** Opens the screen with all apps. */
let home: (() => void) | undefined
/** What the clocks of the village say. */
let clock = () => ''

/** Tells the case what the phone of this village is like. */
export function setUp(start: () => void, time: () => string) {
  home = start
  clock = time
}

/** What is on the screen now: another object for everything that was opened. */
export const onScreen = (): object | undefined => shown

/** Puts the phone away, whatever it shows. */
export function putAway() {
  const it = shown
  if (!it) return
  shown = undefined
  it.over.remove()
  visualViewport?.removeEventListener('resize', fit)
  it.gone()
}

/** The keyboard of a phone covers a part of the page without making it smaller. */
function fit() {
  const seen = visualViewport?.height ?? innerHeight
  shown?.over.style.setProperty('--seen', `${seen}px`)
  shown?.over.classList.toggle('phone-typing', seen < innerHeight * TYPING)
}

/** Shows the time of the village at the top of the phone. */
export function tick() {
  const time = shown?.over.querySelector('time')
  if (time && time.textContent !== clock()) time.textContent = clock()
}

/**
 * Shows something on the screen of the phone; what was there before is closed. `gone` is
 * called once it is no longer shown. Returns a function that puts the phone away if it
 * still shows this.
 */
export function onPhone(
  title: string,
  content: HTMLElement,
  gone: () => void = () => {},
  start = false,
): () => void {
  putAway()
  const over = document.createElement('div')
  over.className = 'phone-over'
  over.innerHTML = `
    <section class="phone" role="dialog">
      <div class="phone-top" aria-hidden="true"><time></time><span>Dorfnetz <i></i><i></i><i></i></span></div>
      <header class="phone-head">
        <button type="button" class="phone-back" aria-label="Alle Apps">${icon(BACK)}</button>
        <h2></h2>
        <button type="button" class="phone-close" aria-label="Handy weglegen">${icon(CROSS)}</button>
      </header>
      <div class="phone-screen"></div>
      <button type="button" class="phone-home" aria-label="${start ? 'Handy weglegen' : 'Alle Apps'}"><i></i></button>
    </section>`
  const find = <T extends HTMLElement>(selector: string) =>
      over.querySelector<T>(selector)!,
    phone = find('.phone')
  phone.setAttribute('aria-label', title)
  phone.classList.toggle('phone-start', start)
  find('h2').textContent = title
  // The phone is the window now, and has the name.
  content.removeAttribute('role')
  content.removeAttribute('aria-label')
  find('.phone-screen').append(content)
  find('.phone-back').hidden = start
  const back = () => (start ? putAway() : home?.())
  find('.phone-back').onclick = find('.phone-home').onclick = back
  find('.phone-close').onclick = putAway
  over.onclick = ({ target }) => {
    if (target === over) putAway()
  }
  // Touches are not for the game below.
  for (const type of ['mousedown', 'pointerdown', 'touchstart'])
    over.addEventListener(type, (event) => event.stopPropagation())
  // Neither are texts, nor the keys that press a button.
  for (const type of ['keydown', 'keyup'] as const)
    over.addEventListener(type, (event) => {
      const writes =
        event.target instanceof Element &&
        event.target.closest('input, textarea, select')
      if (writes || ['Enter', ' ', 'Tab'].includes(event.key))
        event.stopPropagation()
      if (type === 'keydown' && event.key === 'Escape') {
        event.stopPropagation()
        putAway()
      }
    })
  document.body.append(over)
  const mine = (shown = { over, gone })
  visualViewport?.addEventListener('resize', fit)
  fit()
  tick()
  find(start ? '.phone-close' : '.phone-back').focus({ preventScroll: true })
  return () => {
    if (shown === mine) putAway()
  }
}
