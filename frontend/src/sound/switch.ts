import { showKey } from '../map/action-keys'
import { addApp } from '../phone/apps'
import { type Mode, sound } from './sound'

const SPEAKER = 'M0 4h2v4H0zM2 3h1v6H2zM3 2h1v8H3zM4 1h1v10H4z'
/** What the button shows for each choice. */
const FACES: Record<Mode, { text: string; path: string }> = {
  all: {
    text: 'Ton an',
    path: `${SPEAKER}M8 1h4v2H9v5H8zM6 7h3v3H6z`,
  },
  effects: {
    text: 'Ohne Musik',
    path: `${SPEAKER}M6 4h1v4H6zM8 2h1v2H8zM9 4h1v4H9zM8 8h1v2H8z`,
  },
  off: {
    text: 'Ton aus',
    path: `${SPEAKER}M7 4h1v1H7zM8 5h1v2H8zM7 7h1v1H7zM10 4h1v1h-1zM9 5h1v2H9zM10 7h1v1h-1z`,
  },
}

/** Adds the button for all sound, effects only and silence; M does the same. */
export function createSwitch(after: Element): () => void {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'hud-sound'
  showKey(button, 'M')
  button.innerHTML =
    '<svg viewBox="0 0 12 12" aria-hidden="true"><path/></svg><span></span>'
  const show = () => {
    const { text, path } = FACES[sound.mode]
    button.querySelector('span')!.textContent = text
    button.querySelector('path')!.setAttribute('d', path)
  }
  const next = () => {
    sound.toggle()
    show()
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'm' || event.key === 'M') next()
  }
  button.onclick = () => {
    next()
    // Otherwise the space bar would press it again.
    button.blur()
  }
  // Text fields keep their keys to themselves.
  addEventListener('keydown', onKey)
  show()
  after.after(button)
  const removeApp = addApp({
    id: 'sound',
    colour: '#c05a86',
    order: 7,
    label: () => FACES[sound.mode].text,
    icon: () => FACES[sound.mode].path,
    run: next,
    stays: true,
  })
  return () => {
    removeApp()
    removeEventListener('keydown', onKey)
  }
}
