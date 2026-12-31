let shown: HTMLElement | undefined

/** Tells the player why nobody else is there. It stays until that ends or they tap it. */
export function notice(text: string | null) {
  if (text === null) {
    shown?.remove()
    shown = undefined
    return
  }
  // Tapped away, or still there: the next tries need not say the same again.
  if (shown?.textContent === text) return
  shown?.remove()
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'notice'
  button.setAttribute('role', 'status')
  button.dataset.icon = 'info'
  button.textContent = text
  button.onclick = () => button.remove()
  document.body.append(button)
  shown = button
}
