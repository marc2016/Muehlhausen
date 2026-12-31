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

/** Shows all pictures on the phone, and one of them in large after a tap. */
export function showAlbum(album: Album) {
  const page = document.createElement('div'),
    button = (icon: string, label: string, run: () => void) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.icon = icon
      b.textContent = label
      b.onclick = run
      return b
    }
  page.className = 'phone-page'
  const all = () => {
    const text = document.createElement('p'),
      pictures = document.createElement('div')
    pictures.className = 'play-album'
    text.textContent = album.photos.length
      ? 'Die Fotos liegen nur in diesem Browser.'
      : 'Noch leer. Nimm den Fotoapparat aus der Tasche in die Hand.'
    pictures.append(
      ...album.photos.map((photo) => {
        const b = document.createElement('button'),
          image = new Image()
        b.type = 'button'
        image.src = photo.src
        image.alt = `${photo.text}, ${day(photo.at)}`
        b.append(image)
        b.onclick = () => one(photo)
        return b
      }),
    )
    page.replaceChildren(text, pictures)
  }
  const one = (photo: Photo) => {
    const box = document.createElement('div'),
      image = new Image(),
      text = document.createElement('p'),
      row = document.createElement('div'),
      save = document.createElement('a'),
      back = button('back', 'Alle Fotos', all)
    box.className = 'photo'
    image.src = photo.src
    image.alt = photo.text
    text.textContent = `${photo.text}, ${day(photo.at)}`
    save.href = photo.src
    save.download = `muehlhausen-${new Date(photo.at).toISOString().slice(0, 10)}.jpg`
    save.dataset.icon = 'save'
    save.textContent = 'Speichern'
    row.append(
      save,
      button('trash', 'Löschen', () => {
        album.remove(photo)
        all()
      }),
      back,
    )
    box.append(image, text, row)
    page.replaceChildren(box)
    back.focus({ preventScroll: true })
  }
  all()
  onPhone('Fotos', page)
}
