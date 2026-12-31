/** Texts above the map. They are HTML, so that the credit is a real link. */
export interface Hud {
  /** Where the player is: the street and the height above the sea. */
  place(street: string, height: number): void
  /** The season and, on a special day, a greeting. */
  day(season: string, greeting: string): void
  hideHelp(): void
  remove(): void
}

export function createHud(help: string): Hud {
  const hud = document.createElement('div')
  hud.className = 'hud'
  hud.innerHTML = `
    <div class="hud-place"><strong aria-live="polite"></strong><span></span><em hidden></em></div>
    <div class="hud-help"></div>
    <div class="hud-credit">
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
      · Geobasis NRW · EU-DEM, SRTM
    </div>`
  const [street, height, feast, tip] = [
    'strong',
    'span',
    'em',
    '.hud-help',
  ].map((selector) => hud.querySelector<HTMLElement>(selector)!)
  tip.textContent = help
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
    hideHelp: () => (tip.hidden = true),
    remove: () => hud.remove(),
  }
}
