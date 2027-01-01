import { ask, session } from '../account/account'
import { SEASONS, type SeasonName } from '../map/art'
import { REAL_DAY, type TimeNews, type VillageClock } from '../map/calendar'
import { type Lying, LYING } from '../map/snow'
import type { Part } from './menu'

const LENGTHS: [minutes: number, text: string][] = [
  [REAL_DAY, 'so lange wie in echt'],
  [12 * 60, '12 Stunden'],
  [6 * 60, '6 Stunden'],
  [3 * 60, '3 Stunden'],
  [2 * 60, '2 Stunden'],
  [60, '1 Stunde'],
  [30, '30 Minuten'],
  [15, '15 Minuten'],
  [5, '5 Minuten'],
  [1, '1 Minute'],
]

const FORM = `
  <h2>Tag und Nacht</h2>
  <p class="admin-now"></p>
  <form>
    <label>Jahreszeit
      <select name="season"><option value="">nach dem Datum</option></select>
    </label>
    <label>Schnee im Winter
      <select name="snow"><option value="">kommt und geht</option></select>
    </label>
    <label>Tag
      <input name="day" type="date" min="2000-01-01" max="2099-12-31" required>
    </label>
    <label>Uhrzeit
      <input name="time" type="time" required>
    </label>
    <label>Ein Tag dauert
      <select name="length"></select>
    </label>
    <div class="notes-row">
      <button data-icon="check">Einstellen</button>
      <button type="button" class="admin-real" data-icon="clock">Echte Zeit</button>
    </div>
    <p class="admin-state" role="status"></p>
  </form>`

/** Lets an admin set the time in the village; without a server only in this game. */
export const timePart =
  (clock: VillageClock, changed: () => void): Part =>
  () => {
    const part = document.createElement('section')
    part.innerHTML = FORM
    const find = <T extends HTMLElement>(selector: string) =>
        part.querySelector<T>(selector)!,
      season = find<HTMLSelectElement>('[name=season]'),
      snow = find<HTMLSelectElement>('[name=snow]'),
      length = find<HTMLSelectElement>('[name=length]'),
      day = find<HTMLInputElement>('[name=day]'),
      time = find<HTMLInputElement>('[name=time]'),
      state = find('.admin-state'),
      buttons = part.querySelectorAll('button')
    for (const [name, { n }] of Object.entries(SEASONS))
      // Winter without snow is set below.
      if (name !== 'kahl') season.add(new Option(n, name))
    for (const [name, text] of Object.entries(LYING))
      snow.add(new Option(text, name))
    for (const [minutes, text] of LENGTHS)
      length.add(new Option(text, `${minutes}`))

    /** Did the admin choose a day or a time? If not, the clock just goes on. */
    let chosen = false
    const showNow = () => {
      const now = clock.now(),
        text = now.toISOString()
      find('.admin-now').textContent =
        `Im Dorf ist der ${now.toLocaleDateString('de-DE', {
          timeZone: 'UTC',
          dateStyle: 'long',
        })}, ${text.slice(11, 16)} Uhr.`
      if (chosen) return
      day.value = text.slice(0, 10)
      time.value = text.slice(11, 16)
    }
    const fill = () => {
      chosen = false
      const { setting } = clock,
        minutes = `${setting.dayMinutes}`
      if (![...length.options].some(({ value }) => value === minutes))
        length.add(new Option(`${minutes} Minuten`, minutes))
      season.value = setting.season ?? ''
      snow.value = setting.snow ?? ''
      length.value = minutes
      showNow()
    }
    fill()
    // While the admin is in one of the two fields, it must not change.
    for (const field of [day, time]) {
      field.onfocus = field.oninput = () => (chosen = true)
    }
    const timer = setInterval(() => {
      if (part.isConnected) showNow()
      else clearInterval(timer)
    }, 1000)

    const set = async (
      look: SeasonName | null,
      start: number | null,
      dayMinutes: number,
      lies: Lying | null,
    ) => {
      for (const b of buttons) b.disabled = true
      try {
        if (session.account)
          clock.hear(
            await ask<TimeNews>('PUT', 'time', {
              season: look,
              start,
              dayMinutes,
              snow: lies,
            }),
          )
        else clock.set(look, start, dayMinutes, lies)
        changed()
        fill()
        state.textContent = session.account
          ? 'Gilt jetzt für alle im Dorf.'
          : 'Gilt nur hier, bis du die Seite neu lädst.'
      } catch (error) {
        state.textContent = (error as Error).message
      }
      for (const b of buttons) b.disabled = false
    }
    find<HTMLFormElement>('form').onsubmit = (event) => {
      event.preventDefault()
      const now = clock.now(),
        wanted = `${day.value}T${time.value.slice(0, 5)}`,
        same = !chosen || wanted === now.toISOString().slice(0, 16),
        minutes = +length.value,
        real = same && clock.setting.start === null && minutes === REAL_DAY
      void set(
        (season.value || null) as SeasonName | null,
        real ? null : same ? +now : Date.parse(`${wanted}Z`),
        minutes,
        (snow.value || null) as Lying | null,
      )
    }
    find<HTMLButtonElement>('.admin-real').onclick = () =>
      set(null, null, REAL_DAY, null)
    return part
  }
