import { dialog } from '../camp/panel'
import { type BookName, BOOKS } from './books'

/** Opens a book on the phone at its first page. */
export function showBook(name: BookName) {
  const { title, pages } = BOOKS[name],
    { find, say } = dialog(
      'Buch',
      `<div class="poem book"><h3></h3><p aria-live="polite"></p></div>
       <p class="notes-state"></p>
       <div class="notes-row">
         <button type="button" class="book-back" data-icon="left">Zurück</button>
         <button type="button" class="book-on" data-icon="right">Weiter</button>
       </div>`,
    ),
    back = find<HTMLButtonElement>('.book-back'),
    on = find<HTMLButtonElement>('.book-on')
  let page = 0
  const turn = (by: number) => {
    page += by
    find('.book p').textContent = pages[page]
    say(`Seite ${page + 1} von ${pages.length}`)
    back.disabled = page === 0
    on.disabled = page === pages.length - 1
  }
  find('h3').textContent = title
  back.onclick = () => turn(-1)
  on.onclick = () => turn(1)
  turn(0)
}
