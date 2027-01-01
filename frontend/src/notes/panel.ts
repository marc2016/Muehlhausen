import { session } from '../account/account'
import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { sheet } from '../sheet'
import { newId, type Note, notesText, placeText } from './note'
import {
  encoded,
  filesOf,
  marked,
  pass,
  type Shot,
  shares,
  type Spot,
} from './picture'
import { type Claude, memory, type NoteStore, openStore } from './stores'

const DRAFT = 'muehlhausen-note-draft'

const FORM = `
  <form class="notes-write">
    <label for="note-text">Was fehlt hier?</label>
    <textarea id="note-text" rows="4" maxlength="2000" required></textarea>
    <div class="notes-picture" hidden>
      <p>Tippe im Bild auf die Stelle, die du meinst.</p>
      <div></div>
    </div>
    <p class="notes-place"></p>
    <div class="notes-row">
      <button data-icon="save">Speichern</button>
    </div>
    <p class="notes-state" role="status"></p>
  </form>
  <h2></h2>
  <ol></ol>
  <p class="notes-hint"></p>
  <div class="notes-row">
    <button type="button" class="notes-share" data-icon="send" hidden></button>
    <button type="button" class="notes-copy" data-icon="copy">Alle kopieren</button>
  </div>
  <textarea class="notes-all" rows="6" readonly aria-label="Alle Notizen" hidden></textarea>`

/**
 * Lets admins leave notes in the village. Adds an app to the phone, but only
 * for them, and calls `admin` once it is known that an admin plays. Returns a
 * function that takes everything away again.
 */
export function createNotes(
  shoot: () => Promise<Shot>,
  admin: () => void,
): () => void {
  let removed = false,
    leave = () => {},
    removeApp: (() => void) | undefined

  const { claude } = window as { claude?: Claude }
  void openStore(claude, session.account).then((store) => {
    if (!store || removed) return
    const show = () => {
      const panel = writing(store, shoot, () => leave())
      leave = onPhone('Notizen', panel)
      panel.querySelector<HTMLElement>('textarea')!.focus()
    }
    removeApp = addApp({
      id: 'note',
      colour: '#a86a40',
      key: 'B',
      order: 10,
      label: () => 'Notiz',
      icon: () => 'M2 1h8v10H2zM3 3v1h6V3zM3 5v1h6V5zM3 7v1h4V7z',
      run: show,
    })
    admin()
  })
  return () => {
    removed = true
    removeApp?.()
    leave()
  }
}

function writing(
  store: NoteStore,
  shoot: () => Promise<Shot>,
  close: () => void,
) {
  const { panel, say, find } = sheet('Notizen', FORM, close),
    text = find<HTMLTextAreaElement>('#note-text'),
    save = find<HTMLButtonElement>('.notes-write button'),
    title = find('h2'),
    list = find('ol'),
    copy = find<HTMLButtonElement>('.notes-copy'),
    share = find<HTMLButtonElement>('.notes-share'),
    all = find<HTMLTextAreaElement>('.notes-all'),
    frame = find('.notes-picture')
  let notes: Note[] = [],
    files: File[] = [],
    id = newId(),
    shot: Promise<Shot>,
    /** The spot in the picture that was tapped. */
    meant: Spot | undefined

  /** Every note has its own picture and place, also when several are written in a row. */
  const look = async () => {
    meant = undefined
    shot = shoot()
    show(await shot)
  }
  const show = (taken: Shot) => {
    const { image, place } = taken
    find('.notes-place').textContent = placeText(
      meant ? taken.at(meant) : place,
    )
    frame.hidden = !image
    if (!image) return
    const canvas = marked(image, meant ?? taken.spot)
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Bild der Stelle')
    canvas.onclick = ({ clientX, clientY }) => {
      const box = canvas.getBoundingClientRect()
      meant = {
        u: (clientX - box.left) / box.width,
        v: (clientY - box.top) / box.height,
      }
      show(taken)
    }
    frame.lastElementChild!.replaceChildren(canvas)
  }
  text.value = memory.get(DRAFT) ?? ''
  text.oninput = () => memory.set(DRAFT, text.value)
  void look()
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
    void offerPictures(notes)
  }
  /** Made beforehand, because browsers let a page share only right after a press. */
  const offerPictures = async (listed: Note[]) => {
    share.hidden = true
    const made = await filesOf(listed)
    if (listed !== notes) return
    files = made
    share.hidden = !files.length
    share.textContent = shares(files)
      ? 'Mit Bildern teilen'
      : 'Bilder speichern'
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
    item.append(words, where)
    if (note.picture) {
      const picture = document.createElement('img')
      picture.src = note.picture
      picture.alt = 'Bild der Stelle'
      item.append(picture)
    }
    item.append(remove)
    return item
  }

  find<HTMLFormElement>('form').onsubmit = async (event) => {
    event.preventDefault()
    const words = text.value.trim()
    if (!words) return
    save.disabled = true
    say('Wird gespeichert ...')
    try {
      const taken = await shot,
        { image } = taken
      await store.save({
        ...(meant ? taken.at(meant) : taken.place),
        id,
        text: words,
        at: new Date().toISOString(),
        version: __APP_VERSION__,
        ...(image && { picture: encoded(image, meant ?? taken.spot) }),
      })
      id = newId()
      text.value = ''
      memory.set(DRAFT, '')
      say('Gespeichert.')
      void look()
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
  share.onclick = async () => {
    if ((await pass(files, notesText(notes))) === 'saved')
      share.textContent = 'Bilder gespeichert'
  }
  copy.hidden = true
  title.textContent = 'Notizen werden geladen ...'
  void refresh()
  return panel
}
