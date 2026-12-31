type Child = Node | string | null | false | undefined
type Attributes = Record<string, unknown>

/**
 * Makes an element. Attributes beginning with "on" and those the element knows as
 * properties are set as such. Texts stay texts, so nothing a player wrote becomes HTML.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === false) continue
    if (name in element) Object.assign(element, { [name]: value })
    else element.setAttribute(name, String(value))
  }
  element.append(...children.filter((c): c is Node | string => !!c))
  return element
}

const box = h('div', { className: 'toasts', role: 'status' })

/** Says shortly what happened. */
export function toast(text: string, bad = false) {
  if (!box.isConnected) document.body.append(box)
  const it = h('p', { className: bad ? 'bad' : '' }, text)
  // Above an open dialog, which covers everything else.
  const dialogs = document.querySelectorAll('dialog[open]')
  ;(dialogs[dialogs.length - 1] ?? document.body).append(box)
  // Only the newest, so that they never cover the page.
  box.replaceChildren(it)
  setTimeout(() => it.remove(), bad ? 8000 : 4500)
}

/** Does something while its button is off. Returns whether it went well. */
export async function attempt(
  button: HTMLButtonElement | null,
  work: () => Promise<unknown>,
  done?: string,
): Promise<boolean> {
  if (button) button.disabled = true
  try {
    await work()
    if (done) toast(done)
    return true
  } catch (error) {
    toast((error as Error).message, true)
    return false
  } finally {
    if (button) button.disabled = false
  }
}

export function button(
  icon: string,
  text: string,
  work: (it: HTMLButtonElement) => unknown,
  className = '',
) {
  const it = h('button', { type: 'button', className, 'data-icon': icon }, text)
  it.onclick = () => work(it)
  return it
}

/** Opens a dialog over the page. It is gone once it is closed. */
export function dialog(label: string, className: string, ...content: Child[]) {
  const it = h('dialog', { className, 'aria-label': label }, ...content)
  it.onclose = () => {
    if (it.contains(box)) document.body.append(box)
    it.remove()
  }
  // A press beside it closes it.
  it.onpointerdown = (event) => {
    if (event.target === it) it.close()
  }
  document.body.append(it)
  it.showModal()
  return it
}

/** Asks before something that cannot be undone or reaches many. */
export function confirmed(
  title: string,
  text: string,
  verb: string,
  icon = 'trash',
) {
  return new Promise<boolean>((resolve) => {
    let yes = false
    const it = dialog(
      title,
      'ask',
      h(
        'div',
        {},
        h('h2', {}, title),
        h('p', {}, text),
        h(
          'div',
          { className: 'row' },
          button('cross', 'Abbrechen', () => it.close(), 'plain'),
          button(
            icon,
            verb,
            () => {
              yes = true
              it.close()
            },
            'danger',
          ),
        ),
      ),
    )
    it.addEventListener('close', () => resolve(yes))
  })
}

export function card(title: string, ...content: Child[]) {
  return h('section', { className: 'card' }, h('h2', {}, title), ...content)
}

export function field(label: string, input: HTMLElement, hint?: string) {
  return h(
    'label',
    { className: 'field' },
    h('span', {}, label),
    input,
    hint && h('small', {}, hint),
  )
}

export const date = (at: string) =>
  new Date(at).toLocaleDateString('de-DE', { dateStyle: 'medium' })
export const moment = (at: string) =>
  new Date(at).toLocaleString('de-DE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
export const count = (n: number, one: string, many: string) =>
  `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`

/** Shows what the server says, or why it does not. */
export async function fill<T>(
  place: HTMLElement,
  ask: () => Promise<T>,
  show: (answer: T) => Child[],
) {
  try {
    place.replaceChildren(
      ...show(await ask()).filter((c): c is Node | string => !!c),
    )
  } catch (error) {
    place.replaceChildren(
      h('p', { className: 'empty' }, (error as Error).message),
      button('again', 'Noch einmal', () => fill(place, ask, show), 'plain'),
    )
  }
}
