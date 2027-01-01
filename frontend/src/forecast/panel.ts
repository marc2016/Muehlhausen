import type { VillageClock } from '../map/calendar'
import type { WeatherName } from '../map/weather'
import { addApp, runApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { news } from '../phone/news'
import {
  type Change,
  degrees,
  forecast,
  nextChange,
  outlook,
  wordFor,
} from './forecast'
import { weatherPicture } from './picture'
import { Warning } from './warning'

const HOURS = 8
const DAYS = 4
/** So often, in milliseconds, it is looked whether to warn of the weather. */
const LOOK = 15_000

const BEGINS: Partial<Record<WeatherName, string>> = {
  niesel: 'nieselt es',
  regen: 'regnet es',
  gewitter: 'gewittert es',
  schnee: 'schneit es',
}

/** Says in a sentence what comes next. */
function say(change: Change | null): string {
  if (!change) return 'In den nächsten Stunden bleibt es so.'
  const time = change.clock.toISOString().slice(11, 16),
    what = BEGINS[change.kind]
  return change.begins
    ? `Ab etwa ${time} Uhr ${what}.`
    : `Noch bis etwa ${time} Uhr ${what}.`
}

const el = (tag: string, text = '') => {
  const made = document.createElement(tag)
  made.textContent = text
  return made
}

/** The app with the weather of the village. Returns a function that takes it away. */
export function createForecastPanel(clock: VillageClock): () => void {
  const panel = el('div'),
    now = el('div'),
    next = el('p'),
    hours = el('ul'),
    days = el('ul')
  let leave = () => {},
    timer = 0,
    shown = ''
  panel.className = 'forecast phone-page'
  now.className = 'forecast-now'
  hours.className = 'forecast-hours'
  days.className = 'forecast-days'
  panel.append(
    now,
    next,
    el('h3', 'Nächste Stunden'),
    hours,
    el('h3', 'Nächste Tage'),
    days,
  )

  const fill = () => {
    // All of it follows from the time and from what an admin chose.
    const is = `${clock.version} ${clock.now().toISOString().slice(0, 16)}`
    if (is === shown) return
    shown = is
    const here = outlook(clock),
      words = el('div'),
      all = forecast(clock, HOURS, DAYS)
    words.append(el('b', degrees(here.degrees)), wordFor(here))
    now.replaceChildren(weatherPicture(here.kind, here.night), words)
    next.textContent = say(nextChange(clock))
    hours.replaceChildren(
      ...all.hours.map((one) => {
        const row = el('li'),
          word = el('small', one.wet ? `${one.wet} min` : ''),
          picture = weatherPicture(one.kind, one.night)
        picture.setAttribute('role', 'img')
        picture.setAttribute('aria-label', wordFor(one))
        picture.removeAttribute('aria-hidden')
        row.append(
          el('span', `${one.clock.getUTCHours()} Uhr`),
          picture,
          el('span', degrees(one.degrees)),
          word,
        )
        return row
      }),
    )
    days.replaceChildren(
      ...all.days.map((day, n) => {
        const row = el('li'),
          text = el('div'),
          name = day.clock.toLocaleDateString('de-DE', {
            timeZone: 'UTC',
            weekday: 'long',
          }),
          word = wordFor({ kind: day.kind, night: false })
        text.append(
          el('b', n ? name : 'Morgen'),
          el('small', day.wet ? `${word}, ${day.wet} Std.` : word),
        )
        row.append(
          weatherPicture(day.kind),
          text,
          el('span', `${degrees(day.coldest)} / ${degrees(day.warmest)}`),
        )
        return row
      }),
    )
  }

  const removeApp = addApp({
    id: 'weather',
    order: 3.8,
    label: () => 'Wetter',
    icon: () =>
      'M4 2h4v1h1v1h2v1h1v3h-1v1H1V8H0V5h1V4h2V3h1zM2 10h1v2H2zM5 10h1v2H5zM8 10h1v2H8z',
    colour: '#4a8ad0',
    key: 'U',
    run: () => {
      news.see('weather:')
      shown = ''
      fill()
      leave = onPhone('Wetter', panel, () => clearInterval(timer))
      timer = window.setInterval(fill, 1000)
    },
  })
  const warning = new Warning(),
    look = () => {
      const text = warning.update(nextChange(clock))
      if (text === null) news.withdraw('weather:')
      else if (text)
        news.add({
          id: 'weather:',
          topic: 'weather',
          text,
          acts: [
            {
              icon: 'eye',
              label: 'Vorhersage',
              run: () => runApp('weather'),
            },
          ],
          open: () => runApp('weather'),
        })
    },
    looking = window.setInterval(look, LOOK)
  return () => {
    clearInterval(looking)
    news.withdraw('weather:')
    leave()
    removeApp()
  }
}
