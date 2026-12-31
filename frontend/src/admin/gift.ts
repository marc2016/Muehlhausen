import { MOST_COINS, type User, users } from '../account/account'
import type { Part } from './menu'

const FORM = `
  <h2>Taler schenken</h2>
  <p>Wer im Dorf ist, bekommt sie sofort, sonst beim nächsten Besuch.</p>
  <form>
    <label>Spieler suchen
      <input type="search" name="search" autocomplete="off" spellcheck="false" placeholder="Spitzname">
    </label>
    <label>Spieler
      <select name="player" required></select>
    </label>
    <label>Taler
      <input type="number" name="coins" inputmode="numeric" min="1" max="${MOST_COINS}" step="1" value="50" required>
    </label>
    <div class="notes-row gift-coins"></div>
    <div class="notes-row"><button data-icon="check">Schenken</button></div>
    <p class="admin-state" role="status"></p>
  </form>`

const AMOUNTS = [10, 50, 100, 500]

/** Whoever is in the village comes first; the others stay in the order of their visits. */
export const inOrder = (found: readonly User[]) => [
  ...found.filter(({ present }) => present),
  ...found.filter(({ present }) => !present),
]

/** Lets an admin give Taler to a player. */
export const giftPart: Part = () => {
  const part = document.createElement('section')
  part.innerHTML = FORM
  const find = <T extends HTMLElement>(selector: string) =>
      part.querySelector<T>(selector)!,
    form = find<HTMLFormElement>('form'),
    search = find<HTMLInputElement>('[name=search]'),
    player = find<HTMLSelectElement>('[name=player]'),
    coins = find<HTMLInputElement>('[name=coins]'),
    give = find<HTMLButtonElement>('[data-icon=check]'),
    state = find('.admin-state')
  let names = new Map<string, string>(),
    request = 0,
    typing: ReturnType<typeof setTimeout>

  const load = async () => {
    const mine = ++request
    // Until the answer is there, the list may not show who is meant.
    give.disabled = true
    try {
      const found = await users.list({
        search: search.value.trim(),
        order: 'seen',
      })
      // Meanwhile something else was searched.
      if (mine !== request) return
      const before = player.value,
        all = inOrder(found.users)
      names = new Map(all.map(({ id, name }) => [`${id}`, name]))
      player.replaceChildren(
        ...all.map(
          ({ id, name, present }) =>
            new Option(present ? `${name} (im Dorf)` : name, `${id}`),
        ),
      )
      if (names.has(before)) player.value = before
      give.disabled = !all.length
      state.textContent = all.length ? '' : 'Kein Spieler heißt so.'
    } catch (error) {
      if (mine === request) state.textContent = (error as Error).message
    }
  }

  for (const amount of AMOUNTS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.icon = 'coin'
    button.textContent = `${amount}`
    button.setAttribute('aria-label', `${amount} Taler`)
    button.onclick = () => (coins.value = `${amount}`)
    find('.gift-coins').append(button)
  }
  search.oninput = () => {
    clearTimeout(typing)
    give.disabled = true
    typing = setTimeout(load, 300)
  }
  // Enter ends the search and gives nothing yet.
  search.onkeydown = (event) => {
    if (event.key === 'Enter') event.preventDefault()
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    const name = names.get(player.value),
      n = +coins.value
    if (give.disabled || !name) return
    give.disabled = true
    try {
      await users.give(+player.value, n)
      state.textContent = `${name} bekommt ${n.toLocaleString('de-DE')} Taler.`
    } catch (error) {
      state.textContent = (error as Error).message
    }
    give.disabled = false
  }
  void load()
  return part
}
