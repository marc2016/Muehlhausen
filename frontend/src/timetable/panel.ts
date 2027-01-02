import { M } from '../map/map'
import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import type { Line, Moment, Spot, Stop } from './lines'
import { type Plan, partOf, planOf, WIDE } from './plan'

/** What the app needs from the village. */
export interface Timetables {
  trains(): Line[]
  buses(): Line[]
  /** Where the player is. */
  here(): Spot
  /** Leads the player to a stop. */
  lead(name: string, to: Spot): void
}

const COLOURS = [
  '#b8321f',
  '#2458a8',
  '#1f7a4a',
  '#8a4fa0',
  '#a8641a',
  '#b02a6f',
]
export const colour = (n: number) => COLOURS[n % COLOURS.length]
/** The size of the names in the drawing. */
const TEXT = 9

export const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  name = '',
  text = '',
) => {
  const made = document.createElement(tag)
  made.className = name
  made.textContent = text
  return made
}
function svg(tag: string, set: Record<string, string | number>, text = '') {
  const made = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(set))
    made.setAttribute(name, `${value}`)
  made.textContent = text
  return made
}

/** Minutes and seconds, as the trains keep them exactly. */
export const exact = (seconds: number) => {
  const whole = Math.ceil(seconds)
  return `${Math.floor(whole / 60)}:${`${whole % 60}`.padStart(2, '0')}`
}
/** A bus comes as the traffic lets it. */
export const roughly = (seconds: number) =>
  seconds < 45 ? 'gleich' : `${Math.round(seconds / 60)} min`

/** The directions of each line by its name, in their order. */
export function byName(lines: Line[]): [string, Line[]][] {
  const all = new Map<string, Line[]>()
  for (const line of lines)
    all.set(line.name, [...(all.get(line.name) ?? []), line])
  return [...all]
}

/** How a direction is told from the others of its line. */
export function wayOf(line: Line, others: Line[]): string {
  if (line.towards) return `nach ${line.towards}`
  // The first stop that comes at another time in the other direction.
  const stop = line.stops.find(({ name }, i) =>
    others.some((other) => other !== line && other.stops[i]?.name !== name),
  )
  return stop ? `über ${stop.name}` : 'Rundfahrt'
}

/** The sign of a line. */
export function chip(text: string, n: number) {
  const made = el('b', 'timetable-chip', text)
  made.style.background = colour(n)
  return made
}

/**
 * Draws the lines. Returns the drawing and how to move the trains or buses in it.
 * The stop with the name `here` stands out.
 */
export function draw(
  plan: Plan,
  first: number,
  numbered: boolean,
  here?: string,
): [SVGElement, (now: Moment[]) => void] {
  const { high, stops, ways } = plan,
    picture = svg('svg', {
      viewBox: `0 0 ${WIDE} ${Math.round(high)}`,
      class: 'timetable-plan',
      role: 'img',
      'aria-label': `Linienplan: ${stops.map(({ name }) => name).join(', ')}`,
    }),
    moving = svg('g', {})
  ways.forEach((legs, i) =>
    picture.append(
      svg('polygon', {
        points: legs
          .flatMap((leg) => leg.slice(0, -1))
          .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(' '),
        stroke: colour(first + i),
        'stroke-width': numbered ? 6 : 4,
      }),
    ),
  )
  stops.forEach(({ name, x, y }, i) => {
    const dot = svg('circle', { cx: x, cy: y, r: numbered ? 8 : 7 })
    if (name === here) dot.setAttribute('class', 'timetable-here')
    picture.append(dot)
    if (numbered)
      return picture.append(
        svg('text', { x, y: y + 4, 'font-size': 8 }, `${i + 1}`),
      )
    // The name stays within the drawing.
    const half = (name.length * TEXT) / 2 + 4
    picture.append(
      svg(
        'text',
        {
          x: Math.max(half, Math.min(WIDE - half, x)),
          y: y < high / 2 ? y - 13 : y + 22,
          'font-size': TEXT,
          class: 'timetable-name',
        },
        name,
      ),
    )
  })
  picture.append(moving)
  return [
    picture,
    (now) =>
      moving.replaceChildren(
        ...now.flatMap(({ on }, i) =>
          on.map(({ leg, part }) => {
            const { x, y } = partOf(ways[i][leg], part)
            return svg('rect', {
              x: x - 5,
              y: y - 5,
              width: 10,
              height: 10,
              fill: colour(first + i),
            })
          }),
        ),
      ),
  ]
}

/** The app with the lines of the trains and buses. Returns a function that takes it away. */
export function createTimetable(village: Timetables): () => void {
  const panel = el('div', 'timetable phone-page')
  let leave = () => {},
    timer = 0,
    tab = 0,
    way = 0,
    update = () => {}

  const metres = (to: Spot) => {
      const { x, y } = village.here()
      return Math.round(Math.hypot(to.x - x, to.y - y) / M / 10) * 10
    },
    guide = (name: string, to: Spot) => {
      const b = el('button', 'timetable-lead')
      b.type = 'button'
      b.dataset.icon = 'pin'
      b.setAttribute('aria-label', `Zu ${name} führen`)
      b.onclick = () => {
        leave()
        village.lead(name, to)
      }
      return b
    }

  /** A row of buttons of which one is pressed. */
  const choice = (
    label: string,
    all: { name: string; icon: string }[],
    now: number,
    choose: (n: number) => void,
  ) => {
    const row = el('div', 'timetable-tabs')
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', label)
    row.append(
      ...all.map(({ name, icon }, i) => {
        const b = el('button')
        b.type = 'button'
        b.dataset.icon = icon
        b.append(el('span', '', name))
        b.setAttribute('aria-pressed', `${i === now}`)
        b.onclick = () => {
          choose(i)
          fill()
          panel.scrollTop = 0
          panel
            .querySelector<HTMLElement>(
              `[aria-label='${label}'] [aria-pressed=true]`,
            )
            ?.focus({ preventScroll: true })
        }
        return b
      }),
    )
    return row
  }

  /** All stations, the nearest first, with their next trains. */
  const showTrains = (lines: Line[]) => {
    const plan = planOf(lines),
      [picture, move] = draw(plan, 0, false),
      texts: [HTMLElement, number, number][] = [],
      stations = new Map<string, Stop>()
    for (const stop of lines.flatMap(({ stops }) => stops))
      if (!stations.has(stop.name)) stations.set(stop.name, stop)
    const near = [...stations.values()]
      .map((stop) => ({ stop, far: metres(stop) }))
      .sort((a, b) => a.far - b.far)
    panel.append(
      picture,
      el('p', '', 'An diesen Bahnhöfen kannst du einsteigen:'),
    )
    for (const { stop, far } of near) {
      const head = el('div', 'timetable-stop'),
        words = el('div'),
        list = el('ul'),
        now = lines.map((line) => line.now())
      words.append(el('b', '', stop.name), el('small', '', `${far} m entfernt`))
      head.append(words, guide(`Bahnhof ${stop.name}`, stop))
      const rows = lines.flatMap(({ stops }, n) =>
        stops.flatMap(({ name }, i) => {
          if (name !== stop.name) return []
          const row = el('li'),
            time = el('span', 'timetable-time'),
            // Where it goes from here, before it is back.
            after = [...stops.slice(i + 1), ...stops.slice(0, i)].map(
              (one) => one.name,
            ),
            // On a line that comes back, only as far as it goes on.
            end = after.findIndex(
              (one, k) => one === name || after.indexOf(one) < k,
            )
          row.append(
            chip(lines[n].name, n),
            el(
              'span',
              'timetable-to',
              after.slice(0, end < 0 ? undefined : end).join(', '),
            ),
            time,
          )
          texts.push([time, n, i])
          return [{ row, seconds: now[n].seconds[i] ?? Infinity }]
        }),
      )
      rows.sort((a, b) => a.seconds - b.seconds)
      list.append(...rows.map(({ row }) => row))
      panel.append(head, list)
    }
    panel.append(
      el(
        'p',
        'timetable-note',
        'Güterzüge halten nicht und nehmen niemanden mit.',
      ),
    )
    let soonest = ''
    return () => {
      const now = lines.map((line) => line.now())
      move(now)
      for (const [text, n, i] of texts) {
        const seconds = now[n].seconds[i]
        text.textContent = now[n].here[i]
          ? 'hält jetzt'
          : seconds === null
            ? '–'
            : exact(seconds)
      }
      // The next train of a station is always the first one.
      const order = texts
        .map(([, n, i], k) => [now[n].seconds[i] ?? Infinity, k])
        .sort(([a], [b]) => a - b)
        .map(([, k]) => k)
      if (`${order}` === soonest) return
      soonest = `${order}`
      for (const k of order) {
        const row = texts[k][0].parentElement!
        row.parentElement!.append(row)
      }
    }
  }

  /** One direction of a bus line with its stops in order. */
  const showBus = (ways: Line[], n: number) => {
    const line = ways[way % ways.length],
      plan = planOf([line]),
      [picture, move] = draw(plan, n, true),
      list = el('ol'),
      far = line.stops.map(metres),
      nearest = far.indexOf(Math.min(...far)),
      texts = line.stops.map((stop, i) => {
        const row = el('li'),
          words = el('div'),
          time = el('span', 'timetable-time'),
          number = plan.stops.findIndex(({ name }) => name === stop.name) + 1
        words.append(el('span', '', stop.name))
        if (i === nearest) {
          row.className = 'timetable-nearest'
          words.append(el('small', '', `am nächsten, ${far[i]} m`))
        }
        row.append(
          el('b', 'timetable-dot', `${number}`),
          words,
          time,
          guide(`Haltestelle ${stop.name}`, stop),
        )
        list.append(row)
        return time
      })
    list.style.setProperty('--line', colour(n))
    if (ways.length > 1)
      panel.append(
        choice(
          'Richtung',
          ways.map((one) => ({ name: wayOf(one, ways), icon: 'direction' })),
          way % ways.length,
          (i) => (way = i),
        ),
      )
    panel.append(
      picture,
      el('p', '', 'An diesen Haltestellen kannst du einsteigen:'),
      list,
      el(
        'p',
        'timetable-note',
        'Danach beginnt die Runde von vorn. Die Zeiten sind geschätzt, der Bus fährt im Verkehr mit.',
      ),
    )
    return () => {
      const now = line.now()
      move([now])
      texts.forEach((text, i) => {
        const seconds = now.seconds[i]
        text.textContent = now.here[i]
          ? 'hält jetzt'
          : seconds === null
            ? '–'
            : roughly(seconds)
      })
    }
  }

  const fill = () => {
    const trains = village.trains(),
      views = [
        ...(trains.length
          ? [{ name: 'Züge', icon: 'train', show: () => showTrains(trains) }]
          : []),
        ...byName(village.buses()).map(([name, ways], n) => ({
          name: `Linie ${name}`,
          icon: 'bus',
          show: () => showBus(ways, n + 1),
        })),
      ]
    tab = Math.min(tab, Math.max(0, views.length - 1))
    const tabs = choice('Was fährt?', views, tab, (i) => {
      tab = i
      way = 0
    })
    panel.replaceChildren(tabs)
    update = () => {}
    if (views.length) update = views[tab].show()
    else panel.replaceChildren(el('p', '', 'Hier fährt gerade nichts.'))
    update()
  }

  const removeApp = addApp({
    id: 'timetable',
    order: 3.75,
    label: () => 'Fahrplan',
    icon: () =>
      'M3 0h6v1h1v8H9v1h1v1h1v1H9v-1H3v1H1v-1h1v-1h1V9H2V1h1zM3 2v3h6V2zM3 6v2h2V6zM7 6v2h2V6z',
    colour: '#a8322a',
    key: 'Y',
    run: () => {
      fill()
      leave = onPhone('Fahrplan', panel, () => clearInterval(timer))
      timer = window.setInterval(() => update(), 500)
    },
  })
  return () => {
    leave()
    removeApp()
  }
}
