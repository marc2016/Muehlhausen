import { dialog } from '../camp/panel'
import type { Place, Row } from './lot'

/** The sign of the test ground in the corner, and the button for the list. */
export class Sign {
  private readonly state = document.createElement('div')
  private readonly list = document.createElement('button')
  private told = ''

  constructor(count: number, open: () => void) {
    const { state, list } = this
    state.className = 'hud-place track-state'
    state.innerHTML = '<strong>Testgelände</strong><span></span>'
    list.type = 'button'
    list.className = 'hud-action track-list'
    list.dataset.icon = 'car'
    list.textContent = `Fahrzeuge (${count})`
    list.onclick = () => {
      open()
      // Otherwise the space bar would press it again.
      list.blur()
    }
    document.querySelector('.hud')?.prepend(state, list)
    document.body.classList.add('on-track')
  }

  /** The name of the vehicle that the player drives or stands beside. */
  show(name: string) {
    if (name === this.told) return
    this.told = name
    this.state.querySelector('span')!.textContent = name
  }

  remove() {
    this.state.remove()
    this.list.remove()
    document.body.classList.remove('on-track')
  }
}

/** All vehicles by rows on the phone. Returns a function that closes it. */
export function showVehicles(
  rows: readonly Row[],
  does: {
    go: (to: Place) => void
    tidy: () => void
    leave: () => void
  },
): () => void {
  const { find, close } = dialog(
      'Fahrzeuge',
      `<p class="notes-state" role="status">Tippe auf ein Fahrzeug, um hinzugehen.</p>
       <div class="notes-row">
         <button type="button" class="track-back" data-icon="back">Zurück ins Dorf</button>
         <button type="button" class="track-tidy" data-icon="again">Alle zurückstellen</button>
       </div>
       <div class="track-rows"></div>`,
    ),
    button = (text: string, run: () => void) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = text
      b.onclick = () => {
        close()
        run()
      }
      return b
    }
  for (const [name, run] of [
    ['.track-back', does.leave],
    ['.track-tidy', does.tidy],
  ] as const)
    find(name).onclick = () => {
      close()
      run()
    }
  find('.track-rows').append(
    ...rows.map(({ title, places }) => {
      const part = document.createElement('section'),
        head = document.createElement('h2'),
        all = document.createElement('div')
      head.textContent = title
      all.append(
        ...places.map((place) => button(place.name, () => does.go(place))),
      )
      part.append(head, all)
      return part
    }),
  )
  return close
}
