import { ask, session } from '../account/account'
import { type Ctx, disc, mk, outline, R } from '../map/art'
import type { TimeNews, VillageClock } from '../map/calendar'
import {
  nameOf,
  type Weather,
  type WeatherName,
  WEATHERS,
} from '../map/weather'
import type { Part } from './menu'

const NOW: Record<WeatherName, string> = {
  sonne: 'Gerade scheint die Sonne im Dorf.',
  wolken: 'Gerade ist es im Dorf bewölkt.',
  niesel: 'Gerade nieselt es im Dorf.',
  regen: 'Gerade regnet es im Dorf.',
  gewitter: 'Gerade gewittert es im Dorf.',
  schnee: 'Gerade schneit es im Dorf.',
}

const FORM = `
  <h2>Wetter</h2>
  <p class="weather-now"></p>
  <button type="button" class="weather-own" data-icon="again">Wechselt von selbst</button>
  <div class="weather"></div>
  <label>Wie lange
    <select>
      <option value="">bis ich es ändere</option>
      <option value="10">10 Minuten</option>
      <option value="30">30 Minuten</option>
      <option value="60">1 Stunde</option>
      <option value="180">3 Stunden</option>
    </select>
  </label>
  <p class="admin-state" role="status"></p>`

function cloud(g: Ctx, y: number, light = '#e4ebf4', dark = '#b4c0d4') {
  disc(g, 7, 7 + y, 4, 3.5, light)
  disc(g, 12, 6 + y, 4.5, 4.5, light)
  R(g, 3, 7 + y, 14, 3.5, light)
  disc(g, 15.5, 8.5 + y, 2.5, 2, light)
  R(g, 4, 9.5 + y, 13, 1, dark)
}
function sun(g: Ctx, x: number, y: number, r: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    R(
      g,
      x - 0.75 + Math.cos(a) * (r + 2.5),
      y - 0.75 + Math.sin(a) * (r + 2.5),
      1.5,
      1.5,
      '#f0a83a',
    )
  }
  disc(g, x, y, r, r, '#ffd24a')
}
function drops(g: Ctx, count: number, long: number) {
  for (let i = 0; i < count; i++)
    R(g, 4 + (i * 12) / (count - 1), 11.5 + (i % 2), 1, long, '#4a8ad0')
}

const ICONS: Record<WeatherName, (g: Ctx) => void> = {
  sonne: (g) => sun(g, 10, 8, 4),
  wolken: (g) => {
    sun(g, 14, 5, 2.5)
    cloud(g, 3)
  },
  niesel: (g) => {
    cloud(g, -1)
    drops(g, 4, 1)
  },
  regen: (g) => {
    cloud(g, -1, '#aebcd2', '#8494b0')
    drops(g, 5, 3)
  },
  gewitter: (g) => {
    cloud(g, -1, '#7a86a4', '#5a6484')
    for (const [x, y, w] of [
      [10, 8.5, 3],
      [9, 10, 3],
      [8, 11.5, 5],
      [10, 13, 2],
      [9.5, 14.5, 1.5],
    ])
      R(g, x, y, w, 1.5, '#ffd24a')
  },
  schnee: (g) => {
    cloud(g, -1)
    for (const [x, y] of [
      [4, 12],
      [8, 13.5],
      [12, 12],
      [15.5, 13.5],
    ])
      R(g, x, y, 1.5, 1.5, '#ffffff')
  },
}

/**
 * Lets an admin choose the weather; without a server only in this game.
 * `forecast` says what the weather is after a change.
 */
export const weatherPart =
  (clock: VillageClock, forecast: () => Weather): Part =>
  () => {
    const part = document.createElement('section')
    part.innerHTML = FORM
    const find = <T extends HTMLElement>(selector: string) =>
        part.querySelector<T>(selector)!,
      own = find<HTMLButtonElement>('.weather-own'),
      time = find<HTMLSelectElement>('select'),
      state = find('.admin-state'),
      kinds = new Map<WeatherName, HTMLButtonElement>()

    const show = () => {
      const kind = clock.chosen?.kind
      own.setAttribute('aria-pressed', `${!kind}`)
      for (const [name, button] of kinds)
        button.setAttribute('aria-pressed', `${name === kind}`)
      find('.weather-now').textContent = NOW[nameOf(forecast())]
    }
    const set = async (kind: WeatherName | null) => {
      const buttons = [own, ...kinds.values()],
        minutes = kind && time.value ? +time.value : null
      for (const b of buttons) b.disabled = true
      try {
        if (session.account)
          clock.hear(await ask<TimeNews>('PUT', 'weather', { kind, minutes }))
        else clock.choose(kind, minutes)
        state.textContent = session.account
          ? 'Gilt jetzt für alle im Dorf.'
          : 'Gilt nur hier, bis du die Seite neu lädst.'
        show()
      } catch (error) {
        state.textContent = (error as Error).message
      }
      for (const b of buttons) b.disabled = false
    }

    for (const [name, text] of Object.entries(WEATHERS)) {
      const button = document.createElement('button'),
        [c, g] = mk(20, 16)
      ICONS[name as WeatherName](g)
      button.type = 'button'
      button.append(outline(c), text)
      button.onclick = () => set(name as WeatherName)
      kinds.set(name as WeatherName, button)
      find('.weather').append(button)
    }
    own.onclick = () => set(null)
    // Another time counts from now on for the weather that is chosen already.
    time.onchange = () => clock.chosen && void set(clock.chosen.kind)
    show()
    const timer = setInterval(() => {
      if (part.isConnected) show()
      else clearInterval(timer)
    }, 1000)
    return part
  }
