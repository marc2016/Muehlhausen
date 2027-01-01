import { api, type Day, type Range, type Statistics } from './api'
import { columns, line, rows, week } from './charts'
import { button, card, count, date, h } from './dom'
import type { Page } from './main'
import { months, time, vehicles } from './sums'

const RANGES: Record<Range, string> = {
  week: '7 Tage',
  month: '30 Tage',
  year: '12 Monate',
}
const LENGTHS = [
  'unter 5 min',
  '5 bis 15 min',
  '15 bis 30 min',
  '30 bis 60 min',
  '1 bis 2 h',
  'über 2 h',
]
const REFRESH = 60_000

const tile = (label: string, value: string, more: string) =>
  h(
    'section',
    { className: 'card number' },
    h('h2', {}, label),
    h('strong', {}, value),
    h('p', {}, more),
  )

const wide = (it: HTMLElement) => {
  it.classList.add('wide')
  return it
}

function show(now: Statistics, range: Range) {
  const yearly = range === 'year',
    days = yearly ? months(now.days, now.since) : now.days,
    name = ({ day }: Day) =>
      yearly
        ? new Date(`${day}-15T12:00`).toLocaleDateString('de-DE', {
            month: 'long',
            year: 'numeric',
          })
        : date(`${day}T12:00`),
    points = (of: (day: Day) => number) =>
      days.map((day) => ({ name: name(day), value: of(day) })),
    last = yearly ? undefined : 'heute',
    played = now.days.reduce((sum, day) => sum + day.seconds, 0),
    visits = now.lengths.reduce((sum, n) => sum + n, 0),
    rides = vehicles(now.rides),
    period = `in ${range === 'year' ? '12 Monaten' : range === 'month' ? '30 Tagen' : '7 Tagen'}`,
    mean = yearly ? ' an einem durchschnittlichen Tag' : '',
    busiest = Math.max(...now.week.flat()),
    players = (n: number) =>
      `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} Spieler`
  return [
    h(
      'p',
      { className: 'total' },
      now.since
        ? `Gezählt wird seit dem ${date(`${now.since}T12:00`)}, ohne Namen zu speichern.`
        : 'Gezählt wird, sobald jemand ins Dorf kommt.',
    ),
    h(
      'div',
      { className: 'numbers' },
      tile('Spieler', now.players.toLocaleString('de-DE'), `da ${period}`),
      tile('Spielzeit', time(played), 'alle zusammen'),
      tile(
        'Besuch im Schnitt',
        visits ? time(played / visits) : '–',
        `bei ${count(visits, 'Besuch', 'Besuchen')}`,
      ),
      tile(
        'Gleichzeitig',
        now.peak.toLocaleString('de-DE'),
        'waren höchstens da',
      ),
    ),
    h(
      'div',
      { className: 'charts' },
      card(
        'Spieler pro Tag',
        ...columns(
          points((day) => day.players),
          { rest: `Verschiedene Leute im Dorf${mean}`, text: players, last },
        ),
      ),
      card(
        'Spielzeit pro Tag',
        ...columns(
          points((day) => day.seconds / 3600),
          {
            rest: `Alle zusammen${mean}`,
            text: (hours) => time(hours * 3600),
            tick: (hours) => `${hours.toLocaleString('de-DE')} h`,
            last,
          },
        ),
      ),
      wide(
        card(
          'Wann gespielt wird',
          ...week(now.week, {
            rest: busiest
              ? 'Spielzeit nach Wochentag und Uhrzeit'
              : 'Noch hat niemand gespielt.',
            text: time,
          }),
        ),
      ),
      card(
        'Wie lange ein Besuch dauert',
        h('p', { className: 'tip' }, 'Anzahl der Besuche'),
        rows(
          LENGTHS.map((name, i) => ({ name, value: now.lengths[i] })),
          (n) => n.toLocaleString('de-DE'),
        ),
      ),
      card(
        'Beliebte Fahrzeuge',
        h(
          'p',
          { className: 'tip' },
          rides.length
            ? 'Zeit am Steuer, alle zusammen'
            : 'Noch ist niemand gefahren, seit gezählt wird.',
        ),
        rides.length > 0 && rows(rides, time),
      ),
      wide(
        card(
          'Konten insgesamt',
          ...line(
            points((day) => day.accounts),
            {
              rest: `${count(now.days[now.days.length - 1].accounts, 'Konto', 'Konten')} gibt es heute`,
              text: (n) => count(n, 'Konto', 'Konten'),
              last,
            },
          ),
        ),
      ),
    ),
  ]
}

export const showStatistics: Page = (place) => {
  let range: Range = 'month',
    shown = ''
  const content = h('div', { className: 'content' }),
    buttons = Object.entries(RANGES).map(([id, title]) => {
      const it = h('button', { type: 'button' }, title)
      it.onclick = () => {
        range = id as Range
        mark()
        void load()
      }
      return it
    }),
    mark = () =>
      buttons.forEach((it, i) => {
        const on = Object.keys(RANGES)[i] === range
        it.classList.toggle('plain', !on)
        it.setAttribute('aria-pressed', String(on))
      })
  place.append(
    h(
      'div',
      { className: 'ranges', role: 'group', 'aria-label': 'Zeitraum' },
      ...buttons,
    ),
    content,
  )
  mark()

  const load = async () => {
    const wanted = range
    try {
      const now = await api.statistics(wanted),
        // What is read stays as it is unless there is something new.
        next = wanted + JSON.stringify(now)
      if (wanted !== range || next === shown) return
      shown = next
      content.replaceChildren(...show(now, wanted))
    } catch (error) {
      if (wanted !== range) return
      shown = ''
      content.replaceChildren(
        h('p', { className: 'empty' }, (error as Error).message),
        button('again', 'Noch einmal', () => load(), 'plain'),
      )
    }
  }
  void load()
  const timer = setInterval(() => document.hidden || void load(), REFRESH)
  return () => clearInterval(timer)
}
