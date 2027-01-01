import { h } from './dom'
import { top } from './sums'

export interface Point {
  /** What it stands for, such as a day. */
  name: string
  value: number
}

interface Plot {
  /** What stands above the chart while nothing is touched. */
  rest: string
  /** A value in words. */
  text: (value: number) => string
  /** A value on the axis. */
  tick?: (value: number) => string
  /** The names below the first and the last point, if not their own. */
  first?: string
  last?: string
}

const number = (n: number) =>
  n.toLocaleString('de-DE', { maximumFractionDigits: 1 })

/** Everything in a chart once more in words. */
const list = (lines: string[]) =>
  h(
    'details',
    {},
    h('summary', {}, 'Als Liste'),
    lines.length
      ? h('ul', {}, ...lines.map((line) => h('li', {}, line)))
      : h('p', {}, 'Noch nichts.'),
  )

/** The line above a chart, and what makes it follow the pointer. */
function teller(rest: string) {
  const tip = h('p', { className: 'tip', 'aria-live': 'polite' }, rest)
  return {
    tip,
    tell: (mark: HTMLElement, text: string) => {
      mark.onpointerenter = mark.onpointerdown = () => (tip.textContent = text)
    },
    leave: (place: HTMLElement) => {
      place.onpointerleave = () => (tip.textContent = rest)
    },
  }
}

function frame(points: Point[], most: number, plot: Plot, marks: Node[]) {
  const tick = plot.tick ?? number,
    last = points.length - 1
  return [
    h(
      'div',
      { className: 'plot' },
      h(
        'div',
        { className: 'ticks', 'aria-hidden': 'true' },
        ...[most, most / 2, 0].map((n) => h('small', {}, tick(n))),
      ),
      h('div', { className: 'marks', 'aria-hidden': 'true' }, ...marks),
    ),
    h(
      'div',
      { className: 'axis', 'aria-hidden': 'true' },
      h('small', {}, plot.first ?? points[0].name),
      h('small', {}, plot.last ?? points[last].name),
    ),
  ]
}

const words = (points: Point[], { text }: Plot) =>
  list(
    points
      .filter(({ value }) => value)
      .reverse()
      .map(({ name, value }) => `${name}: ${text(value)}`),
  )

/** Upright bars, mostly one for each day. */
export function columns(points: Point[], plot: Plot) {
  const most = top(Math.max(...points.map(({ value }) => value))),
    { tip, tell, leave } = teller(plot.rest),
    bars = h('div', { className: 'bars' })
  for (const { name, value } of points) {
    const bar = h('i', {}),
      slot = h('span', {}, bar)
    bar.style.height = `${(value / most) * 100}%`
    tell(slot, `${name}: ${plot.text(value)}`)
    bars.append(slot)
  }
  leave(bars)
  return [tip, ...frame(points, most, plot, [bars]), words(points, plot)]
}

const SVG = 'http://www.w3.org/2000/svg'

function shape(tag: string, attributes: Record<string, string>) {
  const it = document.createElementNS(SVG, tag)
  for (const [name, value] of Object.entries(attributes))
    it.setAttribute(name, value)
  return it
}

/** A line for what grows slowly. */
export function line(points: Point[], plot: Plot) {
  const most = top(Math.max(...points.map(({ value }) => value))),
    { tip, tell, leave } = teller(plot.rest),
    last = points.length - 1,
    at = ({ value }: Point, i: number) =>
      `${(i / last) * 100},${100 - (value / most) * 100}`,
    path = points.map(at).join(' '),
    svg = shape('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none' }),
    slots = h('div', { className: 'bars over' }),
    dot = h('b', { className: 'dot' })
  svg.append(
    shape('polygon', { points: `0,100 ${path} 100,100` }),
    shape('polyline', { points: path, 'vector-effect': 'non-scaling-stroke' }),
  )
  const show = (i: number) => {
    dot.style.left = `${(i / last) * 100}%`
    dot.style.bottom = `${(points[i].value / most) * 100}%`
  }
  show(last)
  points.forEach(({ name, value }, i) => {
    const slot = h('span', {})
    tell(slot, `${name}: ${plot.text(value)}`)
    slot.addEventListener('pointerenter', () => show(i))
    slot.addEventListener('pointerdown', () => show(i))
    slots.append(slot)
  })
  leave(slots)
  slots.addEventListener('pointerleave', () => show(last))
  return [
    tip,
    ...frame(points, most, plot, [
      h('div', { className: 'line' }, svg, dot, slots),
    ]),
    words(points, plot),
  ]
}

/** Lying bars with their names and values, which need no list. */
export function rows(points: Point[], text: (value: number) => string) {
  const most = Math.max(...points.map(({ value }) => value), 1)
  return h(
    'dl',
    { className: 'rows' },
    ...points.map(({ name, value }) => {
      const bar = h('i', {})
      bar.style.setProperty('--part', String(value / most))
      return h(
        'div',
        {},
        h('dt', {}, name),
        h('dd', {}, bar, h('b', {}, text(value))),
      )
    }),
  )
}

const WEEKDAYS = [
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
  'Samstag',
  'Sonntag',
]
/** How many shades there are beside that of nothing. */
const SHADES = 6

/** The hours of the week, the darker the more. */
export function week(
  values: number[][],
  { rest, text }: Pick<Plot, 'rest' | 'text'>,
) {
  const most = Math.max(...values.flat()),
    { tip, tell, leave } = teller(rest),
    grid = h('div', { className: 'week', 'aria-hidden': 'true' }),
    lines: string[] = []
  values.forEach((hours, day) => {
    grid.append(h('small', {}, WEEKDAYS[day].slice(0, 2)))
    hours.forEach((value, hour) => {
      const cell = h('i', {
          'data-shade': Math.ceil((value / (most || 1)) * SHADES),
        }),
        words = `${WEEKDAYS[day]}, ${hour} bis ${hour + 1} Uhr: ${text(value)}`
      tell(cell, words)
      if (value) lines.push(words)
      grid.append(cell)
    })
  })
  grid.append(
    h('small', {}),
    ...[0, 6, 12, 18].map((hour) =>
      h('small', { className: 'hour' }, `${hour} Uhr`),
    ),
  )
  leave(grid)
  return [
    tip,
    grid,
    h(
      'div',
      { className: 'shades', 'aria-hidden': 'true' },
      h('small', {}, 'niemand'),
      ...Array.from({ length: SHADES + 1 }, (_, shade) =>
        h('i', { 'data-shade': shade }),
      ),
      h('small', {}, 'viel Betrieb'),
    ),
    list(lines),
  ]
}
