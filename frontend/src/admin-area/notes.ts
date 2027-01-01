import { type Note, notesText, placeText } from '../notes/note'
import { filesOf, pass, shares } from '../notes/picture'
import { serverStore } from '../notes/stores'
import {
  attempt,
  button,
  confirmed,
  count,
  fill,
  h,
  moment,
  toast,
} from './dom'
import type { Page } from './main'

const store = serverStore()

export const showNotes: Page = (place) => {
  const list = h('div', { className: 'notes' })
  place.append(list)
  const load = () =>
    fill(
      list,
      async () => {
        try {
          return (await store.list()).reverse()
        } catch {
          throw new Error('Die Notizen lassen sich gerade nicht laden.')
        }
      },
      (notes) =>
        notes.length
          ? [
              h(
                'div',
                { className: 'row between' },
                h('p', {}, count(notes.length, 'Notiz', 'Notizen')),
                h(
                  'div',
                  { className: 'row' },
                  sharing(notes),
                  button('copy', 'Alle kopieren', () => copy(notes), 'plain'),
                ),
              ),
              ...notes.map(entry),
            ]
          : [
              h(
                'p',
                { className: 'empty' },
                'Keine Notizen. Im Spiel legst du sie mit der App „Notiz“ auf dem Handy an, samt Bild der Stelle.',
              ),
            ],
    )
  const entry = (note: Note) =>
    h(
      'article',
      { className: 'card' },
      h('p', { className: 'text' }, note.text),
      note.picture &&
        h(
          'a',
          { href: note.picture, target: '_blank', className: 'note-picture' },
          h('img', {
            src: note.picture,
            alt: 'Bild der Stelle',
            loading: 'lazy',
          }),
        ),
      h(
        'div',
        { className: 'row between' },
        h(
          'small',
          {},
          `${placeText(note)}. ${moment(note.at)}, Version ${note.version}`,
        ),
        button(
          'trash',
          'Löschen',
          async (it) => {
            if (
              (await confirmed(
                'Notiz löschen?',
                note.text.slice(0, 200),
                'Löschen',
              )) &&
              (await attempt(it, () => store.remove(note.id), 'Gelöscht.'))
            )
              void load()
          },
          'plain',
        ),
      ),
    )
  void load()
}

/** Hands all notes with their pictures on. Hidden until the pictures are there. */
function sharing(notes: Note[]) {
  const oldest = [...notes].reverse()
  let files: File[] = []
  const it = button(
    'send',
    '',
    async () => {
      if ((await pass(files, notesText(oldest))) === 'saved')
        toast('Die Bilder sind gespeichert.')
    },
    'plain',
  )
  it.hidden = true
  void filesOf(oldest).then((made) => {
    files = made
    it.hidden = !files.length
    it.textContent = shares(files) ? 'Mit Bildern teilen' : 'Bilder speichern'
  })
  return it
}

async function copy(notes: Note[]) {
  try {
    await navigator.clipboard.writeText(notesText([...notes].reverse()))
    toast('Alle Notizen sind kopiert.')
  } catch {
    // Browsers allow this only on pages with TLS.
    toast('Kopieren geht nur über https.', true)
  }
}
