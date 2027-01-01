import { type Button, createPad } from '../pad/pad'
import { addApp } from '../phone/apps'
import { degrees, type Outlook, wordFor } from '../forecast/forecast'
import { weatherPicture } from '../forecast/picture'
import { createPhone } from '../phone/phone'
import { addSound } from '../sound/switch'
import { pretzelRow } from '../play/pretzels'
import type { GameMap } from './map'
import { actionIcon } from './action-icons'
import { actionKeys, notForGame, showKey } from './action-keys'
import { MiniMap, type Shows } from './minimap'
import { type Ask, type Guide, VillageMap } from './village'

/** What a button says and does. */
export interface Action {
  label: string
  /** Which button of the controller does it on touch screens. */
  button: Button
  /** The key that always does it. Without one it gets the next free key. */
  key?: string
  /** Another display has a button for it, so only the controller needs it. */
  elsewhere?: true
  run: () => void
}

/** Texts above the map. They are HTML, so that the credit is a real link. */
export interface Hud {
  /** Where the player is: the street and the height above the sea. */
  place(street: string, height: number): void
  /** Shows the surroundings of a place, in units, and what else is there on the mini map. */
  around(map: GameMap, x: number, y: number, shows: Shows): void
  help(text: string): void
  /** The season, what the clocks show and, on a special day, a greeting. */
  day(season: string, time: string, greeting: string): void
  /** What the weather is like in the village. */
  weather(now: Outlook): void
  /** How full the stomach is, in pretzels. */
  hunger(pretzels: number): void
  /** How many players are online, or null when there is no connection. */
  online(players: number | null): void
  /** Which of the zoom buttons still lead further. */
  zoom(nearer: boolean, further: boolean): void
  hideHelp(): void
  /** Lets an admin go to a place on the map of the village. */
  teleport(go: (x: number, y: number) => void): void
  /** Opens the map of the village to choose a place. Returns a function that closes it. */
  pick(asks: Ask): () => void
  /** Shows a button for each thing the player can do here; `driving` also needs pedals. */
  actions(list: Action[], driving?: boolean): void
  /** Does what the button with this key does. Returns whether there is one. */
  press(event: KeyboardEvent): boolean
  remove(): void
}

/** How long a help text stays, in milliseconds. */
const READ = 9000
const OSM =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>'
const CREDIT = `${OSM}<span> · Geobasis NRW · EU-DEM, SRTM</span>`

export function createHud(
  help: string,
  zoom: (by: number) => void,
  guide: Guide,
): Hud {
  const hud = document.createElement('div')
  hud.className = 'hud'
  hud.innerHTML = `
    <div class="hud-place">
      <div><strong aria-live="polite"></strong><span class="hud-height"><span></span><time></time></span></div>
      <div><span class="hud-weather"><b></b><span></span></span><span class="hud-online"></span><em hidden></em></div>
    </div>
    <button class="hud-map" type="button" aria-label="Dorfkarte öffnen">
      <canvas></canvas>
      <svg viewBox="0 0 9 9" aria-hidden="true"><path d="M5 0h4v4H8V2H7v1H6V2h1V1H5zM0 5h1v2h1V6h1v1H2v1h2v1H0z"/></svg>
    </button>
    <canvas class="hud-hunger" role="img"></canvas>
    <div class="hud-help"></div>
    <div class="hud-zoom">
      <button type="button" aria-label="Näher heran" data-icon="plus"></button>
      <button type="button" aria-label="Weiter weg" data-icon="minus"></button>
    </div>
    <div class="hud-actions"></div>
    <div class="hud-credit">${CREDIT}</div>`
  const [street, height, clock, online, feast, tip] = [
    'strong',
    '.hud-height span',
    'time',
    '.hud-online',
    'em',
    '.hud-help',
  ].map((selector) => hud.querySelector<HTMLElement>(selector)!)
  const sky = hud.querySelector<HTMLElement>('.hud-weather')!
  let skyNow = ''
  const mini = new MiniMap(hud.querySelector('.hud-map canvas')!)
  const hunger = pretzelRow(hud.querySelector('.hud-hunger')!)
  let around: [map: GameMap, x: number, y: number, shows: Shows]
  const village = new VillageMap(
    hud.querySelector('.hud-map')!,
    () => around[0],
    () => ({ x: around[1], y: around[2] }),
    () => around[3],
    guide,
  )
  let read: ReturnType<typeof setTimeout>
  const tell = (text: string) => {
    tip.textContent = text
    tip.hidden = false
    clearTimeout(read)
    read = setTimeout(() => (tip.hidden = true), READ)
  }
  tell(help)
  const buttons = hud.querySelector('.hud-actions')!
  let offered: Action[] = [],
    keys: string[] = []
  const zooms = [...hud.querySelectorAll<HTMLButtonElement>('.hud-zoom button')]
  zooms.forEach((b, i) =>
    b.addEventListener('click', () => {
      zoom(i ? 1 : -1)
      b.blur()
    }),
  )
  showKey(zooms[0], '+')
  showKey(zooms[1], '-')
  showKey(hud.querySelector('.hud-map')!, 'N')
  const removeSound = addSound()
  const pad = createPad(hud)
  const removeApp = addApp({
      id: 'map',
      colour: '#3f7fc0',
      key: 'N',
      order: 1,
      label: () => 'Karte',
      icon: () => 'M1 2h3v8H1zM5 3h2v8H5zM8 2h3v8H8z',
      run: () => hud.querySelector<HTMLElement>('.hud-map')!.click(),
    }),
    removePhone = createPhone(document.querySelector('.play-side')!, {
      place: () => street.textContent!,
      time: () => clock.textContent!,
      about: () => `${height.textContent}${online.textContent}`,
      credit: CREDIT,
    })
  document.body.append(hud)
  let season = ''
  return {
    place(name, metres) {
      if (street.textContent !== name) street.textContent = name
      height.textContent = `${Math.round(metres)} m ü. NHN · ${season && `${season} · `}`
    },
    day(name, time, greeting) {
      season = name
      clock.textContent = time
      feast.textContent = greeting
      feast.hidden = !greeting
    },
    weather(now) {
      const text = `${degrees(now.degrees)} ${wordFor(now)}`
      if (text === skyNow) return
      skyNow = text
      const [warmth, word] = sky.querySelectorAll('b, span')
      warmth.textContent = degrees(now.degrees)
      word.textContent = wordFor(now)
      sky.querySelector('canvas')?.remove()
      sky.prepend(weatherPicture(now.kind, now.night))
    },
    help: tell,
    hunger,
    around(...place) {
      around = place
      mini.show(...place)
      village.refresh()
    },
    online(players) {
      const text = players === null ? 'Offline' : `${players} online`
      if (online.textContent !== text) online.textContent = text
    },
    zoom(nearer, further) {
      zooms[0].disabled = !nearer
      zooms[1].disabled = !further
    },
    actions(all, driving = false) {
      pad.offer(all, driving)
      const list = all.filter((action) => !action.elsewhere)
      const same =
        list.length === offered.length &&
        list.every(
          ({ label, key }, i) =>
            label === offered[i].label && key === offered[i].key,
        )
      offered = list
      if (same) return
      keys = actionKeys(list)
      buttons.replaceChildren(
        ...list.map(({ label }, i) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'hud-action'
          button.dataset.icon = actionIcon(label)
          button.textContent = label
          if (keys[i]) showKey(button, keys[i])
          button.addEventListener('click', () => {
            offered[i]?.run()
            // Otherwise the space bar would press it again.
            button.blur()
          })
          return button
        }),
      )
    },
    press(event) {
      if (notForGame(event)) return false
      const action = offered[keys.indexOf(event.key.toUpperCase())]
      action?.run()
      return !!action
    },
    pick: (asks) => village.pick(asks),
    teleport: (go) => (village.go = go),
    hideHelp: () => (tip.hidden = true),
    remove() {
      clearTimeout(read)
      removePhone()
      removeApp()
      removeSound()
      pad.remove()
      village.remove()
      hud.remove()
    },
  }
}
