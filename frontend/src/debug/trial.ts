import type { Game } from 'phaser'

import type { Part } from '../admin/menu'
import { halve, isHalved } from '../screen'
import { forget, recall, remember } from '../storage'
import { meter, type Part as Work, PARTS, STUTTER } from './meter'

/**
 * Measures the game on a device by itself: the same flight over the village on a stormy
 * evening at full and at half the drawing size, and in the sun, each after the page has
 * started anew. What has to outlast
 * the page is kept in the browser.
 */

/** So many seconds the flight takes, after some in which the start fades away. */
const FLIGHT = 60
const CALM = 5
/** From then to then everything is seen from as far away as possible. */
const WIDE = [28, 40] as const
/** As fast as a car, in metres per second. */
const PACE = 22
/** Around the middle of the village, in metres. */
const ROUTE = [
  [866, 779],
  [880, 700],
  [760, 640],
  [655, 612],
  [700, 700],
] as const
/** A thunderstorm in the evening: lights, rain and wet streets. */
const STORM = '?datum=2026-10-15T20:30&wetter=gewitter'
/** Everything casts a shadow then, which it does not in the storm. */
const SUN = '?datum=2026-07-10T14:00&wetter=sonne'
/** Whoever has closed the page meanwhile is not sent on the flight much later, in milliseconds. */
const LATE = 10 * 60_000
const MB = 1024 * 1024

/** Phaser's names, written out because Phaser itself does not load in the unit tests. */
const PRE_STEP = 'prestep',
  POST_STEP = 'poststep',
  POST_RENDER = 'postrender',
  HIDDEN = 'hidden',
  VISIBLE = 'visible'

/** One after the other. */
const FLIGHTS = [
  { size: 'full', address: STORM },
  { size: 'half', address: STORM },
  { size: 'sun', address: SUN },
] as const
type Size = (typeof FLIGHTS)[number]['size']

/** Starts the page for a flight. */
const begin = (n: number) =>
  leave(FLIGHTS[n].size === 'half', FLIGHTS[n].address)

/** How one flight went; lengths are in milliseconds, memory is in bytes. */
export interface Result {
  size: Size
  /** The browser has closed or reloaded the page before the end. */
  broken?: true
  screen: string
  fps: number
  /** The same near and from far away. */
  near: number
  wide: number
  /** Nineteen of twenty frames are shorter than this. */
  most: number
  longest: number
  stutters: number
  work: number
  /** What took most of it. */
  heaviest: [part: Work, length: number][]
  memory: number
  kept: number
}

interface State {
  began: number
  /** The flight is on; if the page starts while it is, something has ended it. */
  flying?: true
  /** What was chosen and where the page was before. */
  halved: boolean
  search: string
  results: Partial<Result>[]
}

/** The flight that is going on, if there is one. */
function going(now = Date.now()): State | null {
  try {
    const state = JSON.parse(recall('trial') ?? 'null') as State | null
    if (
      state &&
      now - state.began < LATE &&
      state.results.length < FLIGHTS.length
    )
      return state
  } catch {
    // Damaged: as if there were none.
  }
  forget('trial')
  return null
}

const keep = (state: State) => remember('trial', JSON.stringify(state))

/** Is the game to start by itself, because it is being measured? */
export const onTrial = () => going() !== null

/** Starts the page again for the next flight. */
function leave(half: boolean, search: string) {
  halve(half)
  if (location.search === search) location.reload()
  else location.search = search
}

/** Where the view is after so many seconds, in metres. */
export function routeAt(seconds: number): [x: number, y: number] {
  const legs = ROUTE.map(([x, y], i) => {
      const [u, v] = ROUTE[(i + 1) % ROUTE.length]
      return { x, y, u: u - x, v: v - y, long: Math.hypot(u - x, v - y) }
    }),
    around = legs.reduce((sum, { long }) => sum + long, 0)
  let far = (seconds * PACE) % around
  for (const { x, y, u, v, long } of legs) {
    if (far <= long) return [x + (u * far) / long, y + (v * far) / long]
    far -= long
  }
  return [ROUTE[0][0], ROUTE[0][1]]
}

const rate = (lengths: number[]) =>
  lengths.length
    ? (1000 * lengths.length) / lengths.reduce((a, b) => a + b, 0)
    : 0

/** The figures of a flight from the lengths of its frames. */
export function sumUp(near: number[], wide: number[]) {
  const all = [...near, ...wide].sort((a, b) => a - b)
  return {
    fps: rate(all),
    near: rate(near),
    wide: rate(wide),
    most: all[Math.floor(all.length * 0.95)] ?? 0,
    longest: all.at(-1) ?? 0,
    stutters: all.filter((length) => length > STUTTER).length,
  }
}

const NAMES: Record<Size, string> = {
  full: 'Gewitter, volle Auflösung',
  half: 'Gewitter, halbe Auflösung',
  sun: 'Sonne, volle Auflösung',
}
const n = (value = 0) =>
  value.toLocaleString('de-DE', { maximumFractionDigits: value < 10 ? 1 : 0 })

/** All of it as text to paste into a chat. */
export function trialText(results: Partial<Result>[], device: string): string {
  return [
    'Messung aus Mühlhausen',
    ...results.flatMap((r) => [
      `${NAMES[r.size!]}${r.screen ? ` (${r.screen})` : ''}:`,
      ...(r.broken
        ? ['- Der Browser hat die Seite vor dem Ende geschlossen.']
        : [
            `- ${n(r.fps)} Bilder/s (nah ${n(r.near)}, ganz weit weg ${n(r.wide)})`,
            `- 95 von 100 Bildern unter ${n(r.most)} ms, längstes ${n(r.longest)} ms`,
            `- ${r.stutters}-mal gestockt, Rechenzeit ${n(r.work)} ms je Bild`,
            `- Am meisten: ${r.heaviest!.map(([part, length]) => `${part} ${n(length)} ms`).join(', ')}`,
            `- ${n(r.memory! / MB)} MB Grafikspeicher, ${n(r.kept! / MB)} MB gemerkte Bilder (jeweils höchstens)`,
          ]),
    ]),
    `Version: ${__APP_VERSION__}`,
    `Gerät: ${device}`,
  ].join('\n')
}

/** What the flight needs of the village. */
export interface Ground {
  /** The map is still dark. */
  loading(): boolean
  /** Lets the view leave the character. */
  rise(): void
  /** Looks at a place in metres, from near or from as far away as possible. */
  look(x: number, y: number, wide: boolean): void
  memory(): { memory: number; kept: number }
}

/** A board in the middle of the screen that keeps touches from the game. */
function board(text: string) {
  const all = document.createElement('div'),
    words = document.createElement('p'),
    row = document.createElement('div')
  all.className = 'trial'
  all.setAttribute('role', 'dialog')
  all.setAttribute('aria-label', 'Messung')
  words.textContent = text
  words.setAttribute('role', 'status')
  all.append(words, row)
  const button = (label: string, run: (button: HTMLButtonElement) => void) => {
    const one = document.createElement('button')
    one.type = 'button'
    one.textContent = label
    one.onclick = () => run(one)
    row.append(one)
  }
  document.body.append(all)
  return { all, words, button }
}

function done(state: State) {
  const text = trialText(state.results, navigator.userAgent),
    { all, words, button } = board(text)
  all.classList.add('trial-done')
  button('Kopieren', (one) => {
    navigator.clipboard.writeText(text).then(
      () => (one.textContent = 'Kopiert'),
      // Not every browser allows it, so the text is selected for copying by hand.
      () => getSelection()?.selectAllChildren(words),
    )
  })
  button('Zurück zum Spiel', () => leave(state.halved, state.search))
}

/** Goes on with a measurement if one is on. Returns how to stop it when the village closes. */
export function goOnTrial(game: Game, ground: Ground): () => void {
  const state = going()
  if (!state) return () => {}
  const { size } = FLIGHTS[state.results.length]
  /** Keeps how it went; then comes the next flight or the end. */
  const end = (result: Partial<Result>) => {
    delete state.flying
    state.results.push({ size, ...result })
    if (state.results.length < FLIGHTS.length) {
      keep(state)
      begin(state.results.length)
    } else {
      forget('trial')
      done(state)
    }
  }
  if (state.flying) {
    end({ broken: true })
    return () => {}
  }
  keep({ ...state, flying: true })

  const { all, words, button } = board('Messung beginnt ...'),
    { events } = game,
    near: number[] = [],
    wide: number[] = [],
    works: number[][] = [],
    /** The debug display runs the meter itself while it is open. */
    measures = !recall('debug'),
    updated = () => meter.mark('Übriges Spiel'),
    drawn = () => meter.mark('Ausgabe')
  let calm: number | undefined,
    begun: number | undefined,
    last: number | undefined,
    noted = 0,
    memory = 0,
    kept = 0
  const skip = () => (last = undefined)
  const frame = () => {
    const now = performance.now()
    if (measures) meter.begin(() => '')
    if (begun === undefined) {
      if (ground.loading()) return
      if (calm === undefined) {
        ground.rise()
        calm = now
      }
      ground.look(...routeAt(0), false)
      if (now - calm < CALM * 1000) return
      begun = now
    }
    const at = (now - begun) / 1000,
      far = at >= WIDE[0] && at < WIDE[1]
    if (last !== undefined) (far ? wide : near).push(now - last)
    last = now
    if (at >= FLIGHT) {
      const parts = PARTS.map((part, i): [Work, number] => [
        part,
        works.reduce((sum, one) => sum + one[i], 0) / (works.length || 1),
      ])
      stop()
      end({
        ...sumUp(near, wide),
        screen: `${game.scale.width} x ${game.scale.height}`,
        work: parts.reduce((sum, [, length]) => sum + length, 0),
        heaviest: parts.sort((a, b) => b[1] - a[1]).slice(0, 3),
        memory,
        kept,
      })
      return
    }
    ground.look(...routeAt(at), far)
    if (now < noted + 1000) return
    noted = now
    const seen = ground.memory(),
      { parts } = meter.figures()
    memory = Math.max(memory, seen.memory)
    kept = Math.max(kept, seen.kept)
    works.push(PARTS.map((part) => parts[part]))
    words.textContent = `Messung ${state.results.length + 1} von ${FLIGHTS.length}, noch ${Math.ceil(FLIGHT - at)} Sekunden. Bitte nicht berühren.`
  }
  const stop = () => {
    if (measures) meter.stop()
    events.off(PRE_STEP, frame)
    events.off(POST_STEP, updated)
    events.off(POST_RENDER, drawn)
    events.off(HIDDEN, skip)
    events.off(VISIBLE, skip)
    all.remove()
    void light?.then((lock) => lock.release()).catch(() => {})
  }
  // Otherwise the screen turns dark, as nobody touches it. Not every browser can do that.
  const light = navigator.wakeLock?.request('screen')
  light?.catch(() => {})
  if (measures) {
    meter.start()
    events.on(POST_STEP, updated)
    events.on(POST_RENDER, drawn)
  }
  events.on(PRE_STEP, frame)
  events.on(HIDDEN, skip)
  events.on(VISIBLE, skip)
  button('Abbrechen', () => {
    stop()
    forget('trial')
    leave(state.halved, state.search)
  })
  return stop
}

/** Begins a measurement from the menu for admins. */
export const trialPart: Part = () => {
  const part = document.createElement('section')
  part.innerHTML = `
    <h2>Messung</h2>
    <p>Misst etwa vier Minuten lang von selbst, wie flüssig das Spiel auf diesem Gerät läuft. Das Spiel startet dabei dreimal neu. Am Ende kannst du das Ergebnis kopieren.</p>
    <button type="button" data-icon="clock">Messen</button>`
  part.querySelector('button')!.onclick = () => {
    const state: State = {
      began: Date.now(),
      halved: isHalved(),
      search: location.search,
      results: [],
    }
    // Without a memory of the browser it would end after the first start.
    if (keep(state)) begin(0)
  }
  return part
}
