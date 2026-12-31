import { Core, type Game, WEBGL } from 'phaser'

import { session } from '../account/account'
import type { Part } from '../admin/menu'
import { putAway } from '../phone/case'
import { halve, isHalved } from '../screen'
import { fetchServerInfo } from '../server'
import { recall, remember } from '../storage'
import { errors } from './errors'
import {
  findings,
  headline,
  NOTHING,
  report,
  rows,
  type State,
} from './findings'
import { BEAT, meter } from './meter'

/** What only the village can say. */
export type Village = Pick<
  State,
  'place' | 'textures' | 'memory' | 'kept' | 'zoom' | 'players'
> & { street: string }

/** Milliseconds between two updates of the display, and between two questions to the server. */
const REFRESH = 500
const ASK = 5000

const HTML = `
  <strong></strong>
  <ul></ul>
  <details>
    <summary>Alle Werte</summary>
    <dl></dl>
    <button type="button" data-icon="copy">Kopieren</button>
  </details>`

export interface Debug {
  /** Turns the display on and off in the menu for admins. */
  part: Part
  remove(): void
}

/** Lets admins see how the game runs, on a display in `hud`. `loading`: Is the map still dark? */
export function createDebug(
  hud: Element,
  game: Game,
  village: () => Village,
  loading: () => boolean,
): Debug {
  const panel = document.createElement('section')
  panel.className = 'debug'
  panel.setAttribute('aria-label', 'Debug-Informationen')
  panel.innerHTML = HTML
  const find = <T extends HTMLElement>(selector: string) =>
      panel.querySelector<T>(selector)!,
    title = find('strong'),
    list = find('ul'),
    details = find<HTMLDetailsElement>('details'),
    figures = find('dl'),
    copy = find<HTMLButtonElement>('button')
  let timers: ReturnType<typeof setInterval>[] = [],
    answer: State['answer']

  const state = (): State => {
    const { width, height } = game.scale
    return {
      ...meter.figures(),
      ...village(),
      things: game.scene
        .getScenes(true)
        .reduce((all, scene) => all + scene.children.length, 0),
      webgl: game.renderer.type === WEBGL,
      screen: `${width} x ${height}${isHalved() ? ' (halbe Auflösung)' : ''}`,
      server: !!session.account,
      answer,
      errors,
      version: __APP_VERSION__,
    }
  }
  const show = () => {
    const now = state(),
      found = findings(now)
    title.textContent = headline(now)
    list.replaceChildren(
      ...(found.length ? found : [{ grave: false, text: NOTHING }]).map(
        ({ grave, text }) => {
          const item = document.createElement('li')
          item.textContent = text
          item.classList.toggle('debug-grave', grave)
          return item
        },
      ),
    )
    // Text that is being selected for copying has to stay.
    if (!details.open || getSelection()?.containsNode(figures, true)) return
    figures.replaceChildren(
      ...rows(now).flatMap(([name, value]) => {
        const term = document.createElement('dt'),
          text = document.createElement('dd')
        term.textContent = name
        text.textContent = value
        return [term, text]
      }),
    )
  }
  const ask = async () => {
    if (!session.account) return
    const start = performance.now()
    answer = (await fetchServerInfo()) ? performance.now() - start : null
  }

  const begin = () => meter.begin(() => village().street, loading()),
    updated = () => meter.mark('Übriges Spiel'),
    drawn = () => meter.mark('Ausgabe'),
    skip = () => meter.skip(),
    { events } = game,
    { PRE_STEP, POST_STEP, POST_RENDER, HIDDEN, VISIBLE } = Core.Events
  const close = () => {
    meter.stop()
    events.off(PRE_STEP, begin)
    events.off(POST_STEP, updated)
    events.off(POST_RENDER, drawn)
    events.off(HIDDEN, skip)
    events.off(VISIBLE, skip)
    timers.forEach(clearInterval)
    timers = []
    panel.remove()
  }
  const open = () => {
    answer = undefined
    meter.start()
    events.on(PRE_STEP, begin)
    events.on(POST_STEP, updated)
    events.on(POST_RENDER, drawn)
    events.on(HIDDEN, skip)
    events.on(VISIBLE, skip)
    timers = [
      setInterval(show, REFRESH),
      setInterval(ask, ASK),
      setInterval(() => meter.beat(!document.hasFocus()), BEAT),
    ]
    void ask()
    show()
    hud.append(panel)
  }

  const part = () => {
    const section = document.createElement('section'),
      heading = document.createElement('h2'),
      button = document.createElement('button')
    heading.textContent = 'Debug-Informationen'
    button.type = 'button'
    const label = () => {
      button.dataset.icon = panel.isConnected ? 'hidden' : 'eye'
      button.textContent = panel.isConnected ? 'Ausblenden' : 'Anzeigen'
    }
    label()
    button.onclick = () => {
      const isOpen = panel.isConnected
      remember('debug', isOpen ? '' : 'open')
      if (isOpen) close()
      else {
        open()
        // On a phone the menu would cover the display.
        putAway()
      }
      label()
    }
    // A test of what the graphics chip costs: the page starts again with it.
    const pixels = document.createElement('button')
    pixels.type = 'button'
    pixels.dataset.icon = 'eye'
    pixels.textContent = isHalved() ? 'Volle Auflösung' : 'Halbe Auflösung'
    pixels.title = 'Lädt das Spiel neu'
    pixels.onclick = () => {
      halve(!isHalved())
      location.reload()
    }
    section.append(heading, button, pixels)
    return section
  }
  details.ontoggle = show
  find('summary').onclick = () => find('summary').blur()
  copy.onclick = async () => {
    copy.blur()
    try {
      await navigator.clipboard.writeText(report(state(), navigator.userAgent))
      copy.textContent = 'Kopiert'
      setTimeout(() => (copy.textContent = 'Kopieren'), 2000)
    } catch {
      // Not every browser allows it, so the figures are selected for copying by hand.
      getSelection()?.selectAllChildren(figures)
    }
  }
  if (recall('debug')) open()
  return { part, remove: close }
}
