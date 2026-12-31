import { type Button, createPad } from '../pad/pad'
import { createSwitch } from '../sound/switch'
import type { GameMap } from './map'
import { MiniMap, type Sign } from './minimap'
import { VillageMap } from './village'

/** What a button says and does. */
export interface Action {
  label: string
  /** Which button of the controller does it on touch screens. */
  button: Button
  /** Another display has a button for it, so only the controller needs it. */
  elsewhere?: true
  run: () => void
}

/** Texts above the map. They are HTML, so that the credit is a real link. */
export interface Hud {
  /** Where the player is: the street and the height above the sea. */
  place(street: string, height: number): void
  /** Shows the surroundings of a place, in units, and what else is there on the mini map. */
  around(map: GameMap, x: number, y: number, signs: readonly Sign[]): void
  help(text: string): void
  /** The season and, on a special day, a greeting. */
  day(season: string, greeting: string): void
  /** How many players are online, or null when there is no connection. */
  online(players: number | null): void
  /** Which of the zoom buttons still lead further. */
  zoom(nearer: boolean, further: boolean): void
  hideHelp(): void
  /** Lets an admin go to a place on the map of the village. */
  teleport(go: (x: number, y: number) => void): void
  /** Shows a button for each thing the player can do here; `driving` also needs pedals. */
  actions(list: Action[], driving?: boolean): void
  remove(): void
}

export function createHud(help: string, zoom: (by: number) => void): Hud {
  const hud = document.createElement('div')
  hud.className = 'hud'
  hud.innerHTML = `
    <div class="hud-place"><strong aria-live="polite"></strong><span class="hud-height"></span><span class="hud-online"></span><em hidden></em></div>
    <button class="hud-map" type="button" aria-label="Dorfkarte öffnen">
      <canvas></canvas>
      <svg viewBox="0 0 9 9" aria-hidden="true"><path d="M5 0h4v4H8V2H7v1H6V2h1V1H5zM0 5h1v2h1V6h1v1H2v1h2v1H0z"/></svg>
    </button>
    <div class="hud-help"></div>
    <div class="hud-zoom">
      <button type="button" aria-label="Näher heran">+</button>
      <button type="button" aria-label="Weiter weg">-</button>
    </div>
    <div class="hud-actions"></div>
    <div class="hud-credit">
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
      · Geobasis NRW · EU-DEM, SRTM
    </div>`
  const [street, height, online, feast, tip] = [
    'strong',
    '.hud-height',
    '.hud-online',
    'em',
    '.hud-help',
  ].map((selector) => hud.querySelector<HTMLElement>(selector)!)
  const mini = new MiniMap(hud.querySelector('canvas')!)
  let around: [map: GameMap, x: number, y: number, signs: readonly Sign[]]
  const village = new VillageMap(
    hud.querySelector('.hud-map')!,
    () => around[0],
    () => ({ x: around[1], y: around[2] }),
    () => around[3],
  )
  tip.textContent = help
  const buttons = hud.querySelector('.hud-actions')!
  let offered: Action[] = []
  const zooms = [...hud.querySelectorAll<HTMLButtonElement>('.hud-zoom button')]
  zooms.forEach((b, i) =>
    b.addEventListener('click', () => {
      zoom(i ? 1 : -1)
      b.blur()
    }),
  )
  const removeSwitch = createSwitch(hud.querySelector('.hud-map')!)
  const pad = createPad(hud)
  document.body.append(hud)
  let time = ''
  return {
    place(name, metres) {
      if (street.textContent !== name) street.textContent = name
      height.textContent = `${Math.round(metres)} m ü. NHN${time && ` · ${time}`}`
    },
    day(season, greeting) {
      time = season
      feast.textContent = greeting
      feast.hidden = !greeting
    },
    help(text) {
      tip.textContent = text
      tip.hidden = false
    },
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
        list.every(({ label }, i) => label === offered[i].label)
      offered = list
      if (same) return
      buttons.replaceChildren(
        ...list.map(({ label }, i) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'hud-action'
          button.textContent = label
          button.addEventListener('click', () => {
            offered[i]?.run()
            // Otherwise the space bar would press it again.
            button.blur()
          })
          return button
        }),
      )
    },
    teleport: (go) => (village.go = go),
    hideHelp: () => (tip.hidden = true),
    remove() {
      removeSwitch()
      pad.remove()
      village.remove()
      hud.remove()
    },
  }
}
