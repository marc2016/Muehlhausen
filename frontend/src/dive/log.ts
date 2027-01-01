import { dialog } from '../camp/panel'
import { portrait } from './picture'
import { AIR } from './sub'
import { DEEP, depthOf, FINDS } from './world'

/** What is shown beside the picture: how deep it is, where, and how much air is left. */
export class Gauge {
  private readonly state = document.createElement('div')
  private readonly book = document.createElement('button')
  private readonly scale = document.createElement('div')
  private told = ''

  constructor(open: () => void) {
    const { state, book, scale } = this
    state.className = 'hud-place dive-state'
    state.innerHTML =
      '<strong></strong><span class="dive-depth"></span><span class="dive-air" role="meter" aria-label="Luft" aria-valuemin="0" aria-valuemax="100"><b>Luft</b><i><i></i></i></span>'
    book.type = 'button'
    book.className = 'hud-action dive-book'
    book.dataset.icon = 'book'
    book.onclick = () => {
      open()
      // Otherwise the space bar would press it again.
      book.blur()
    }
    scale.className = 'dive-scale'
    scale.setAttribute('aria-hidden', 'true')
    const most = depthOf(DEEP)
    for (let m = 0; m <= most; m += 20) {
      const mark = document.createElement('span')
      mark.textContent = `${m} m`
      mark.style.top = `${(m / most) * 100}%`
      scale.append(mark)
    }
    scale.append(document.createElement('i'))
    document.querySelector('.hud')?.prepend(state, book, scale)
    document.body.classList.add('diving')
  }

  show(place: string, y: number, air: number, found: number) {
    const depth = Math.round(depthOf(y)),
      left = Math.ceil(air * 100),
      now = [place, depth, left, found].join()
    if (now === this.told) return
    this.told = now
    const { state, book, scale } = this,
      bar = state.querySelector<HTMLElement>('.dive-air')!
    state.querySelector('strong')!.textContent = place
    state.querySelector('.dive-depth')!.textContent = `${depth} m tief`
    bar.setAttribute('aria-valuenow', String(left))
    bar.classList.toggle('dive-low', air * AIR < 60)
    bar.querySelector<HTMLElement>('i i')!.style.width = `${left}%`
    book.textContent = `Fundbuch ${found}/${FINDS.length}`
    scale.querySelector('i')!.style.top =
      `${(depthOf(y) / depthOf(DEEP)) * 100}%`
  }

  remove() {
    this.state.remove()
    this.book.remove()
    this.scale.remove()
    document.body.classList.remove('diving')
  }
}

/** The log on the phone: what was found, and hints for the rest. */
export function showLog(found: readonly number[], up: () => void): () => void {
  const { find, close } = dialog(
      'Fundbuch',
      `<p class="notes-state" role="status"></p>
       <div class="notes-row"><button type="button" class="dive-up" data-icon="up">Zurück zum See</button></div>
       <ul class="dive-log"></ul>`,
    ),
    left = FINDS.length - found.length
  find('.notes-state').textContent = left
    ? `${found.length} von ${FINDS.length} gefunden`
    : 'Du hast alles gefunden, was es hier unten gibt!'
  find('.dive-up').onclick = () => {
    close()
    up()
  }
  find('.dive-log').append(
    ...FINDS.map(({ name, text, hint }, n) => {
      const li = document.createElement('li'),
        words = document.createElement('div'),
        title = document.createElement('strong'),
        more = document.createElement('p'),
        known = found.includes(n)
      li.classList.toggle('dive-known', known)
      title.textContent = known ? name : '???'
      more.textContent = known ? text : hint
      words.append(title, more)
      li.append(portrait(n, known), words)
      return li
    }),
  )
  return close
}
