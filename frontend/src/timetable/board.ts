import type { Service } from './lines'
import { chip, colour, draw, el, roughly } from './panel'
import { planOf } from './plan'

/** So many buses are told after the next one. */
const LATER = 4
/** These keys move the plan; any other one closes it. */
const MOVES = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']
/** What the next bus is called in a sentence, such as "in etwa 3 Minuten". */
export const soon = (seconds: number) => {
  if (seconds < 45) return 'kommt gleich'
  const minutes = Math.round(seconds / 60)
  return `kommt in etwa ${minutes} ${minutes === 1 ? 'Minute' : 'Minuten'}`
}

interface Departure {
  service: Service
  seconds: number
  here: boolean
}

/** All buses that are on their way here, the soonest first. */
export const departures = (services: Service[]): Departure[] =>
  services
    .flatMap((service) =>
      service.seconds.map((seconds, i) => ({
        service,
        seconds,
        here: service.here && !i,
      })),
    )
    .sort((a, b) => a.seconds - b.seconds)

/**
 * Where a direction goes from a stop, and what tells it from another one with the same
 * goal: a stop on the way there, or else one after it.
 */
export function goalOf(service: Service, all: Service[], here: string): string {
  const { goal, after } = service,
    words = goal ?? 'Rundfahrt',
    same = all.filter(
      (one) =>
        one !== service && one.name === service.name && one.goal === goal,
    ),
    there = ({ name }: { name: string }) => !!goal?.endsWith(` ${name}`),
    other = after.findIndex(
      (stop, i) =>
        stop.name !== here &&
        !there(stop) &&
        same.some((one) => one.after[i]?.name !== stop.name),
    )
  if (other < 0) return words
  const past = after.slice(0, other).some(there)
  return `${words}${past ? ', dann' : ' über'} ${after[other].name}`
}

/** Shows the plan of a bus stop. Returns a function that closes it. */
export function showBoard(name: string, read: () => Service[]): () => void {
  const over = el('div', 'stop-over'),
    plan = el('section', 'stop-plan'),
    head = el('header'),
    page = el('div', 'timetable'),
    next = el('div', 'stop-next'),
    later = el('ul'),
    shut = el('button', '', 'Schließen')
  over.setAttribute('role', 'dialog')
  over.setAttribute('aria-label', `Fahrplan ${name}`)
  plan.tabIndex = -1
  head.append(el('i', '', 'H'), el('h2', '', name))
  page.append(next, later)
  plan.append(head, page)
  shut.type = 'button'
  shut.dataset.icon = 'cross'
  shut.dataset.key = 'Esc'
  over.append(plan, shut)

  const first = read(),
    moving = first.map((service) => {
      const { line, number, after } = service,
        drawn = planOf([line]),
        // The colours are those of the app on the phone, where the trains come first.
        [picture, move] = draw(drawn, number + 1, true, name),
        title = el('h3'),
        list = el('ol'),
        row = (stop: string, time: string) => {
          const item = el('li'),
            words = el('div', '', stop),
            i = drawn.stops.findIndex((one) => one.name === stop)
          item.append(
            el('b', 'timetable-dot', `${i + 1}`),
            words,
            el('span', 'timetable-time', time),
          )
          list.append(item)
          return item
        }
      title.append(
        chip(service.name, number + 1),
        el('span', '', goalOf(service, first, name)),
      )
      list.style.setProperty('--line', colour(number + 1))
      row(name, 'Du bist hier').className = 'timetable-nearest'
      for (const { name: stop, seconds } of after)
        row(stop, `${Math.max(1, Math.round(seconds / 60))} min`)
      page.append(title, picture, list)
      return () => move([line.now()])
    })
  if (first.length)
    page.append(
      el(
        'p',
        'timetable-note',
        'Die Zeiten sind geschätzt, der Bus fährt im Verkehr mit.',
      ),
    )

  const update = () => {
      const now = read(),
        [soonest, ...rest] = departures(now)
      next.replaceChildren(el('p', '', 'Nächster Bus'))
      if (soonest) {
        const { service, seconds, here } = soonest,
          title = el('h3')
        title.append(
          chip(service.name, service.number + 1),
          el('span', '', goalOf(service, now, name)),
        )
        next.append(
          title,
          el('strong', '', here ? 'hält jetzt' : soon(seconds)),
        )
      } else
        next.append(
          el(
            'strong',
            '',
            now.length
              ? 'Gerade ist keiner unterwegs.'
              : 'Hier hält zurzeit keiner.',
          ),
        )
      later.replaceChildren(
        ...rest.slice(0, LATER).map(({ service, seconds, here }) => {
          const row = el('li')
          row.append(
            chip(service.name, service.number + 1),
            el('span', 'timetable-to', goalOf(service, now, name)),
            el(
              'span',
              'timetable-time',
              here ? 'hält jetzt' : roughly(seconds),
            ),
          )
          return row
        }),
      )
      for (const move of moving) move()
    },
    timer = window.setInterval(update, 500),
    close = () => {
      clearInterval(timer)
      removeEventListener('keydown', onKey, true)
      over.remove()
    },
    // Nobody gets stuck who just wants to walk on.
    onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation()
      if (MOVES.includes(event.key)) return plan.focus({ preventScroll: true })
      event.preventDefault()
      if (!event.repeat) close()
    }
  // Touches are not for the game behind it.
  for (const type of ['mousedown', 'pointerdown', 'touchstart'])
    over.addEventListener(type, (event) => event.stopPropagation())
  addEventListener('keydown', onKey, true)
  over.onclick = ({ target }) => {
    if (!plan.contains(target as Node)) close()
  }
  update()
  document.body.append(over)
  plan.focus({ preventScroll: true })
  return close
}
