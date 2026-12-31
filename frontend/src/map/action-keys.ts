/** For what can be done at a place, in the order of its importance. */
const NEXT = ['E', 'F', 'R', 'X', 'C', 'V']

/**
 * The key for each of the actions that are offered at once. Those that always have the
 * same key say so, unless another one before them has it; the others get the next free one.
 */
export function actionKeys(list: readonly { key?: string }[]): string[] {
  const taken = new Set<string>(),
    keys = list.map(({ key }) => {
      if (!key || taken.has(key)) return ''
      taken.add(key)
      return key
    })
  return keys.map((key) => {
    if (key) return key
    const next = NEXT.find((name) => !taken.has(name)) ?? ''
    taken.add(next)
    return next
  })
}

/** How a key is called on a button. */
const NAMES: Record<string, string> = {
  ' ': 'Leer',
  Escape: 'Esc',
  Enter: 'Enter',
}

/** Writes the key on a button. The style sheet shows it only where there is a mouse. */
export function showKey(button: HTMLElement, key: string) {
  button.dataset.key = NAMES[key] ?? key
  button.setAttribute('aria-keyshortcuts', key === ' ' ? 'Space' : key)
}

/** Is this key meant for the browser, or only still held? */
export const notForGame = (event: KeyboardEvent) =>
  event.repeat || event.ctrlKey || event.metaKey || event.altKey

/** Lets a key press a button of the page. Returns a function that ends it. */
export function shortcut(button: HTMLElement, key: string): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (notForGame(event) || event.key.toUpperCase() !== key.toUpperCase())
      return
    // One that is hidden, such as the map in a house, does nothing.
    if (button.checkVisibility()) button.click()
  }
  showKey(button, key)
  addEventListener('keydown', onKey)
  return () => removeEventListener('keydown', onKey)
}
