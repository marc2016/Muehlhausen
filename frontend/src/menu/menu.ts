import { sheet } from '../sheet'
import { type Display, DISPLAYS, hiddenDisplays, setDisplay } from './displays'
import { allTiles } from './tiles'

const icon = (path: string) =>
  `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="${path}"/></svg>`

/** Hides on the page what the player does not want to see. */
function apply(hidden: Set<Display>) {
  for (const name of Object.keys(DISPLAYS) as Display[])
    document.documentElement.classList.toggle(`no-${name}`, hidden.has(name))
}

/**
 * The one button of small screens, for everything that is not needed all the time.
 * `about` says where the player is. The style sheet shows it on such screens only.
 */
export function createMenu(
  hud: Element,
  about: () => string,
  credit: string,
): () => void {
  let panel: HTMLElement | undefined
  const close = () => {
    panel?.remove()
    panel = undefined
  }
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'hud-menu'
  button.setAttribute('aria-label', 'Menü')
  button.innerHTML = icon('M1 2h10v2H1zM1 5h10v2H1zM1 8h10v2H1z')

  const open = () => {
    close()
    const it = sheet(
      'Menü',
      `<header><h2>Menü</h2>
        <button type="button" class="notes-close" aria-label="Schließen">${icon('M1 1h2v1h1v1h1v1h2V3h1V2h1V1h2v2h-1v1H9v1H8v2h1v1h1v1h1v2H9v-1H8V9H7V8H5v1H4v1H3v1H1V9h1V8h1V7h1V5H3V4H2V3H1z')}</button></header>
       <p class="menu-about"></p>
       <div class="menu-tiles"></div>
       <div class="menu-shown"></div>
       <p class="menu-credit">${credit}</p>`,
      close,
    )
    panel = it.panel
    panel.classList.add('menu')
    it.find('.menu-about').textContent = about()
    it.find('.menu-tiles').append(
      ...allTiles().map((tile) => {
        const b = document.createElement('button'),
          show = () => {
            b.innerHTML = icon(tile.icon()) + '<span></span>'
            b.querySelector('span')!.textContent = tile.label()
          }
        b.type = 'button'
        b.onclick = () => {
          if (!tile.stays) close()
          tile.run()
          show()
        }
        show()
        return b
      }),
    )
    const hidden = hiddenDisplays()
    it.find('.menu-shown').append(
      ...(Object.keys(DISPLAYS) as Display[]).map((name) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.setAttribute('role', 'switch')
        b.setAttribute('aria-checked', String(!hidden.has(name)))
        b.textContent = DISPLAYS[name]
        b.onclick = () => {
          const shown = b.getAttribute('aria-checked') !== 'true'
          b.setAttribute('aria-checked', String(shown))
          apply(setDisplay(name, shown))
        }
        return b
      }),
    )
    document.body.append(panel)
    it.find('.notes-close').focus()
  }
  button.onclick = () => {
    // Otherwise the space bar would press it again later.
    button.blur()
    open()
  }
  apply(hiddenDisplays())
  hud.append(button)
  return close
}
