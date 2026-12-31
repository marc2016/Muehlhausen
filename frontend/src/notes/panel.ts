import { session } from '../account/account'
import { shortcut } from '../map/action-keys'
import { addApp } from '../phone/apps'
import { sheet } from '../sheet'
import { newId, type Note, notesText, type Place, placeText } from './note'
import { type Claude, memory, type NoteStore, openStore } from './stores'

const DRAFT = 'muehlhausen-note-draft'

const FORM = `
  <form class="notes-write">
    <label for="note-text">Was fehlt hier?</label>
    <textarea id="note-text" rows="4" maxlength="2000" required></textarea>
    <p class="notes-place"></p>
    <div class="notes-row">
      <button data-icon="save">Speichern</button>
      <button type="button" class="notes-close" data-icon="cross">Schließen</button>
    </div>
    <p class="notes-state" role="status"></p>
  </form>
  <h2></h2>
  <ol></ol>
  <p class="notes-hint"></p>
  <button type="button" class="notes-copy" data-icon="copy">Alle kopieren</button>
  <textarea class="notes-all" rows="6" readonly aria-label="Alle Notizen" hidden></textarea>`

/**
 * Lets admins leave notes in the village. Adds a button to `box`, but only for
 * them, and calls `admin` once it is known that an admin plays. Returns a
 * function that takes everything away again.
 */
export function createNotes(
  box: Element,
  place: () => Place,
  admin: () => void,
): () => void {
  let removed = false,
    panel: HTMLElement | undefined,
    removeApp: (() => void) | undefined,
    removeKey: (() => void) | undefined
  const button = document.createElement('button')
  button.className = 'notes-open'
  button.dataset.icon = 'note'
  button.textContent = 'Notiz'

  const { claude } = window as { claude?: Claude }
  void openStore(claude, session.account).then((store) => {
    if (!store || removed) return
    const show = () => {
      panel?.remove()
      const close = () => {
        panel?.remove()
        panel = undefined
      }
      panel = writing(store, place(), close)
      document.body.append(panel)
      panel.querySelector<HTMLElement>('textarea')!.focus()
    }
    button.onclick = () => {
      // Otherwise the space bar would press it again later.
      button.blur()
      show()
    }
    box.append(button)
    removeKey = shortcut(button, 'B')
    removeApp = addApp({
      id: 'note',
      colour: '#a86a40',
      order: 10,
      label: () => 'Notiz',
      icon: () => 'M2 1h8v10H2zM3 3v1h6V3zM3 5v1h6V5zM3 7v1h4V7z',
      run: show,
    })
    admin()
  })
  return () => {
    removed = true
    button.remove()
    removeApp?.()
    removeKey?.()
    panel?.remove()
  }
}

function writing(store: NoteStore, place: Place, close: () => void) {
  const { panel, say, find } = sheet('Notizen', FORM, close),
    text = find<HTMLTextAreaElement>('#note-text'),
    save = find<HTMLButtonElement>('.notes-write button'),
    title = find('h2'),
    list = find('ol'),
    copy = find<HTMLButtonElement>('.notes-copy'),
    all = find<HTMLTextAreaElement>('.notes-all')
  let notes: Note[] = [],
    id = newId()
  text.value = memory.get(DRAFT) ?? ''
  text.oninput = () => memory.set(DRAFT, text.value)
  find('.notes-place').textContent = placeText(place)
  find('.notes-hint').textContent = store.shared
    ? 'Claude kann diese Notizen lesen.'
    : 'Diese Notizen liegen nur auf diesem Gerät. Bitte kopieren und Claude in den Chat schicken.'

  const refresh = async () => {
    try {
      notes = await store.list()
      title.textContent = notes.length
        ? `Offene Notizen: ${notes.length}`
        : 'Keine offenen Notizen'
    } catch {
      title.textContent = 'Notizen nicht geladen'
    }
    copy.hidden = !notes.length
    all.hidden = true
    list.replaceChildren(...notes.map(entry))
  }
  const entry = (note: Note) => {
    const item = document.createElement('li'),
      words = document.createElement('p'),
      where = document.createElement('small'),
      remove = document.createElement('button')
    words.textContent = note.text
    where.textContent = placeText(note)
    remove.type = 'button'
    remove.dataset.icon = 'trash'
    remove.textContent = 'Löschen'
    let sure = false
    remove.onclick = async () => {
      if (!sure) {
        sure = true
        remove.textContent = 'Wirklich löschen?'
        return
      }
      remove.disabled = true
      try {
        await store.remove(note.id)
        await refresh()
      } catch {
        remove.disabled = false
        remove.textContent = 'Nicht gelöscht. Nochmal?'
      }
    }
    item.append(words, where, remove)
    return item
  }

  find<HTMLFormElement>('form').onsubmit = async (event) => {
    event.preventDefault()
    const words = text.value.trim()
    if (!words) return
    save.disabled = true
    say('Wird gespeichert ...')
    try {
      await store.save({
        ...place,
        id,
        text: words,
        at: new Date().toISOString(),
        version: __APP_VERSION__,
      })
      id = newId()
      text.value = ''
      memory.set(DRAFT, '')
      say('Gespeichert.')
      await refresh()
    } catch {
      say('Nicht gespeichert. Der Text bleibt hier stehen.')
    }
    save.disabled = false
  }
  copy.onclick = async () => {
    const words = notesText(notes)
    try {
      await navigator.clipboard.writeText(words)
      copy.textContent = 'Kopiert'
    } catch {
      // Not every browser allows it, so the text is shown for copying by hand.
      all.hidden = false
      all.value = words
      all.focus()
      all.select()
    }
  }
  copy.hidden = true
  title.textContent = 'Notizen werden geladen ...'
  void refresh()
  return panel
}
