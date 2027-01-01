import {
  pushState,
  type State,
  switchOff,
  switchOn,
  type Wishes,
  wishes,
} from './push'

const ABOUT: Record<State, string> = {
  install:
    'Auf dem iPhone und iPad geht das nur, wenn das Spiel auf dem Home-Bildschirm liegt: in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“ tippen. Öffne es dann von dort.',
  never: 'Dieser Browser kann das leider nicht.',
  denied:
    'Mitteilungen sind für das Spiel gesperrt. Erlaube sie in den Einstellungen deines Geräts oder Browsers.',
  off: 'Dein Gerät meldet sich dann, wenn Freunde ins Dorf kommen oder dir schreiben. Das gilt für alle, die sich gegenseitig in den Kontakten haben.',
  on: 'Dieses Gerät meldet sich, auch wenn das Spiel zu ist.',
}
const TOPICS: [keyof Wishes, string, string][] = [
  ['arrivals', 'friend', 'Freunde kommen ins Dorf'],
  ['messages', 'chat', 'Freunde schreiben'],
]

/** The part of the options about notifications on the real phone. */
export function pushPart(): HTMLElement {
  const box = document.createElement('div'),
    about = document.createElement('p'),
    rows = document.createElement('div'),
    state = document.createElement('p')
  let chosen: Wishes = { arrivals: true, messages: true }
  box.className = 'push'
  rows.className = 'switches'
  state.setAttribute('role', 'status')
  box.append(about, rows, state)

  const change = async (what: Promise<void>) => {
    for (const b of rows.querySelectorAll('button')) b.disabled = true
    state.textContent = ''
    state.textContent = await what.then(
      () => '',
      (error: Error) => error.message,
    )
    fill()
  }
  const row = (icon: string, label: string, on: boolean, run: () => void) => {
    const b = document.createElement('button'),
      words = document.createElement('span')
    b.type = 'button'
    b.dataset.icon = icon
    b.setAttribute('role', 'switch')
    b.setAttribute('aria-checked', String(on))
    words.textContent = label
    b.append(words)
    b.onclick = run
    return b
  }
  const fill = () => {
    const now = pushState(),
      on = now === 'on'
    chosen = wishes() ?? chosen
    about.textContent = ABOUT[now]
    rows.replaceChildren(
      ...(on || now === 'off'
        ? [
            row('phone', 'Auf diesem Gerät', on, () =>
              change(on ? switchOff() : switchOn(chosen)),
            ),
          ]
        : []),
      ...(on
        ? TOPICS.map(([topic, icon, label]) =>
            row(icon, label, chosen[topic], () =>
              change(switchOn({ ...chosen, [topic]: !chosen[topic] })),
            ),
          )
        : []),
    )
  }
  fill()
  return box
}
