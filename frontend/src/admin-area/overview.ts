import { ofYear, SEASONS } from '../map/art'
import { VillageClock } from '../map/calendar'
import { api, type Overview } from './api'
import { count, date, fill, h, moment } from './dom'
import type { Page } from './main'

const REFRESH = 30_000

export const showOverview: Page = (place) => {
  const scene = h('div', { className: 'scene' }),
    numbers = h('div', { className: 'numbers' }),
    lower = h('div', { className: 'two' }),
    clock = new VillageClock()
  place.append(scene, numbers, lower)

  const paint = () => {
    const { night, time, season, greeting } = clock.moment()
    scene.style.setProperty('--night', String(night))
    scene.dataset.season = ofYear(season)
    scene.replaceChildren(
      h('strong', {}, time),
      h('span', {}, [SEASONS[season].n, greeting].filter(Boolean).join(' · ')),
    )
  }
  void api.time().then(
    (news) => {
      clock.hear(news)
      paint()
    },
    // The rest of the page says that the server does not answer.
    () => scene.remove(),
  )

  let shown = ''
  const load = () =>
    fill(numbers, api.overview, (now) => {
      // The chart stays as it is unless there is something new, also while it is read.
      const next = JSON.stringify([now.days, now.registration, now.mail])
      if (next !== shown) lower.replaceChildren(chart(now.days), state(now))
      shown = next
      return [
        number('Im Dorf', now.present, `von ${now.maxPlayers} Plätzen`),
        number('Heute da', now.seenToday, `${now.seenThisWeek} in 7 Tagen`),
        number(
          'Konten',
          now.accounts,
          `${now.newThisWeek} neu in 7 Tagen, ${now.blocked} gesperrt`,
        ),
        number(
          'Bestätigte E-Mails',
          now.withAddress,
          `${now.accounts - now.withAddress} noch nicht bestätigt`,
        ),
      ]
    })
  void load()
  const timers = [
    setInterval(() => document.hidden || void load(), REFRESH),
    setInterval(() => scene.isConnected && paint(), 1000),
  ]
  return () => timers.forEach(clearInterval)
}

const number = (label: string, value: number, more: string) =>
  h(
    'section',
    { className: 'card number' },
    h('h2', {}, label),
    h('strong', {}, value.toLocaleString('de-DE')),
    h('p', {}, more),
  )

function chart(days: Overview['days']) {
  const most = Math.max(4, ...days.map((day) => day.accounts)),
    all = days.reduce((sum, day) => sum + day.accounts, 0),
    text = (day: Overview['days'][number]) =>
      `${date(`${day.day}T12:00`)}: ${count(day.accounts, 'neues Konto', 'neue Konten')}`,
    tip = h('p', { className: 'tip', 'aria-live': 'polite' }),
    rest = `${count(all, 'neues Konto', 'neue Konten')} in 30 Tagen`
  tip.textContent = rest
  const bars = h('div', { className: 'bars', 'aria-hidden': 'true' })
  for (const day of days) {
    const bar = h('i', {})
    bar.style.height = `${(day.accounts / most) * 100}%`
    const slot = h('span', {}, bar)
    slot.onpointerenter = slot.onpointerdown = () =>
      (tip.textContent = text(day))
    bars.append(slot)
  }
  bars.onpointerleave = () => (tip.textContent = rest)
  return h(
    'section',
    { className: 'card' },
    h('h2', {}, 'Neue Konten'),
    tip,
    h(
      'div',
      { className: 'plot' },
      h('small', { className: 'top' }, String(most)),
      bars,
    ),
    h(
      'div',
      { className: 'axis' },
      h('small', {}, date(`${days[0].day}T12:00`)),
      h('small', {}, 'heute'),
    ),
    h(
      'details',
      {},
      h('summary', {}, 'Als Liste'),
      h(
        'ul',
        {},
        ...days
          .filter((day) => day.accounts)
          .reverse()
          .map((day) => h('li', {}, text(day))),
      ),
    ),
  )
}

function state(now: Overview) {
  const line = (label: string, text: string, good?: boolean) =>
    h(
      'div',
      {},
      h('dt', {}, label),
      h(
        'dd',
        good === undefined
          ? {}
          : { className: good ? 'mark good' : 'mark off' },
        text,
      ),
    )
  return h(
    'section',
    { className: 'card' },
    h('h2', {}, 'Server'),
    h(
      'dl',
      {},
      line(
        'Neue Konten',
        now.registration ? 'erlaubt' : 'gestoppt',
        now.registration,
      ),
      line(
        'E-Mails',
        now.mail ? 'eingerichtet' : 'nicht eingerichtet',
        now.mail,
      ),
      line('Spielstände', now.games.toLocaleString('de-DE')),
      line('Notizen', now.notes.toLocaleString('de-DE')),
      line('Version', now.version),
      line('Läuft seit', moment(now.startedAt)),
    ),
  )
}
