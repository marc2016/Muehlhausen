import { dialog } from '../camp/panel'
import type { Poem } from './poems'

/** Shows a poem on the phone until the player closes it or walks away. */
export function showPoem({ title, lines }: Poem, n: number, of: number) {
  const { find } = dialog(
    'Poesieweg',
    `<div class="poem"><h3></h3><p></p></div>
     <p class="notes-state" role="status"></p>`,
    true,
  )
  find('h3').textContent = title
  find('.poem p').textContent = lines.join('\n')
  find('.notes-state').textContent = `Tafel ${n + 1} von ${of}`
}
