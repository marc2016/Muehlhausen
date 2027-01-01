import { ask, session } from '../account/account'
import { weatherPicture } from '../forecast/picture'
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
      const button = document.createElement('button')
      button.type = 'button'
      button.append(weatherPicture(name as WeatherName), text)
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
