import type { Canvas } from '../map/art'
import { onPhone } from '../phone/case'
import type { FlowerName } from '../map/plants'
import { type Thing, picture } from '../play/things'
import type { Album, Photo } from './album'
import { POCKETS } from '../vehicles/pocket'
import { CATCHES, type Catch } from './catches'
import { type Device, DEVICES, NAMES } from './gear'
import type { Held } from './held'
import { icon } from './look'

/** Copies a picture, because the same one may be shown in several places. */
export function copy(from: Canvas, scale: number): HTMLCanvasElement {
  const to = document.createElement('canvas')
  to.width = from.width
  to.height = from.height
  to.getContext('2d')!.drawImage(from, 0, 0)
  to.className = 'play-icon'
  to.style.width = `${from.width * scale}px`
  to.setAttribute('aria-hidden', 'true')
  return to
}

/** What makes the player faster comes first, because it is wanted most often. */
export const SHOWN: Device[] = [
  ...POCKETS,
  ...DEVICES.filter(
    (device) => !(POCKETS as readonly Device[]).includes(device),
  ),
]

/** The devices in the bag, one of which is in hand. */
export function deviceButtons(
  held: Held | null,
  take: (held: Held | null) => void,
  rockets: number,
  bouquet: readonly FlowerName[] = [],
): HTMLElement[] {
  // There is no bouquet before the player has bound one.
  return SHOWN.filter((device) => device !== 'bouquet' || bouquet.length).map(
    (device) =>
      holdButton(
        device,
        held,
        icon(device, bouquet),
        device === 'rocket' ? `${NAMES.rocket} ${rockets}` : NAMES[device],
        take,
      ),
  )
}

/** Takes something in hand, or puts it away if it is there already. */
export function holdButton(
  what: Held,
  held: Held | null,
  picture: Canvas,
  label: string,
  take: (held: Held | null) => void,
): HTMLElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-pressed', String(what === held))
  button.append(copy(picture, 1), label)
  button.onclick = () => take(what === held ? null : what)
  return button
}

/** What was caught, and what is still unknown. */
export function catchRows(caught: Partial<Record<Catch, number>>) {
  return (Object.keys(CATCHES) as Catch[]).map((name) => {
    const row = document.createElement('li'),
      text = document.createElement('span'),
      thing: Thing = CATCHES[name],
      count = caught[name]
    row.classList.toggle('play-unknown', !count)
    text.textContent = count ? `${thing.name} ${count}` : '???'
    row.append(copy(picture(thing), 1.5), text)
    return row
  })
}

const day = (at: number) =>
  new Date(at).toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    // The clock of the village keeps the local time in the UTC fields.
    timeZone: 'UTC',
  })

/** The small pictures of the album; a tap shows one in large. */
export function albumButtons(album: Album, changed: () => void) {
  return album.photos.map((photo) => {
    const button = document.createElement('button'),
      image = new Image()
    button.type = 'button'
    image.src = photo.src
    image.alt = `${photo.text}, ${day(photo.at)}`
    button.append(image)
    button.onclick = () =>
      show(photo, () => {
        album.remove(photo)
        changed()
      })
    return button
  })
}

/** Shows all pictures on the phone. */
export function showAlbum(album: Album) {
  const page = document.createElement('div'),
    text = document.createElement('p'),
    pictures = document.createElement('div')
  page.className = 'phone-page'
  pictures.className = 'play-album'
  page.append(text, pictures)
  const fill = () => {
    text.textContent = album.photos.length
      ? 'Die Fotos liegen nur in diesem Browser.'
      : 'Noch leer. Nimm den Fotoapparat aus der Tasche in die Hand.'
    pictures.replaceChildren(...albumButtons(album, fill))
  }
  fill()
  onPhone('Fotos', page)
}

function show(photo: Photo, remove: () => void) {
  const dialog = document.createElement('dialog'),
    image = new Image(),
    text = document.createElement('p'),
    row = document.createElement('div'),
    save = document.createElement('a')
  dialog.className = 'photo'
  image.src = photo.src
  image.alt = photo.text
  text.textContent = `${photo.text}, ${day(photo.at)}`
  save.href = photo.src
  save.download = `muehlhausen-${new Date(photo.at).toISOString().slice(0, 10)}.jpg`
  save.dataset.icon = 'save'
  save.textContent = 'Speichern'
  const button = (icon: string, label: string, run: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.icon = icon
    b.textContent = label
    b.onclick = () => {
      run()
      dialog.close()
    }
    return b
  }
  row.append(
    save,
    button('trash', 'Löschen', remove),
    button('cross', 'Schließen', () => {}),
  )
  dialog.append(image, text, row)
  dialog.onclose = () => dialog.remove()
  // The keys are for the picture now, not for the game behind it.
  dialog.addEventListener('keydown', (event) => event.stopPropagation())
  document.body.append(dialog)
  dialog.showModal()
}
