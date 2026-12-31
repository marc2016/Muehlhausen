import type { GameMap } from './map'
import { MiniMap } from './minimap'

/** Texts above the map. They are HTML, so that the credit is a real link. */
export interface Hud {
  /** Where the player is: the street and the height above the sea. */
  place(street: string, height: number): void
  /** Shows the surroundings of a place, in units, on the mini map. */
  around(map: GameMap, x: number, y: number): void
  /** How many players are online, or null when there is no connection. */
  online(players: number | null): void
  hideHelp(): void
  remove(): void
}

export function createHud(help: string): Hud {
  const hud = document.createElement('div')
  hud.className = 'hud'
  hud.innerHTML = `
    <div class="hud-place"><strong aria-live="polite"></strong><span class="hud-height"></span><span class="hud-online"></span></div>
    <canvas class="hud-map" role="img" aria-label="Minikarte"></canvas>
    <div class="hud-help"></div>
    <div class="hud-credit">
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
      · Geobasis NRW · EU-DEM, SRTM
    </div>`
  const [street, height, online, tip] = [
    'strong',
    '.hud-height',
    '.hud-online',
    '.hud-help',
  ].map((selector) => hud.querySelector<HTMLElement>(selector)!)
  const mini = new MiniMap(hud.querySelector('canvas')!)
  tip.textContent = help
  document.body.append(hud)
  return {
    place(name, metres) {
      if (street.textContent !== name) street.textContent = name
      height.textContent = `${Math.round(metres)} m ü. NHN`
    },
    around: (map, x, y) => mini.show(map, x, y),
    online(players) {
      const text = players === null ? 'Offline' : `${players} online`
      if (online.textContent !== text) online.textContent = text
    },
    hideHelp: () => (tip.hidden = true),
    remove: () => hud.remove(),
  }
}
