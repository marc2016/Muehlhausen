import type { Part } from '../admin/menu'
import { putAway } from '../phone/case'

/** The part of the admin menu that leads to the test ground. */
export const trackPart =
  (begin: () => void): Part =>
  () => {
    const part = document.createElement('section')
    part.innerHTML = `
      <h2>Testgelände</h2>
      <p>Alle Fahrzeuge aus dem Spiel nebeneinander, zum Ausprobieren. Zurück geht es genau hierher.</p>
      <button type="button" data-icon="car">Zum Testgelände</button>`
    part.querySelector('button')!.onclick = () => {
      putAway()
      begin()
    }
    return part
  }
