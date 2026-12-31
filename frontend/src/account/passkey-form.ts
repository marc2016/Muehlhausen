import { session } from './account'
import { canUsePasskeys, type Passkey, passkeys } from './passkey'

const FORM = `
  <p>Mit einem Passkey meldest du dich mit Finger, Gesicht oder der PIN deines Geräts an, ohne Passwort. Dein Finger und dein Gesicht verlassen das Gerät nicht.</p>
  <ol></ol>
  <div class="passkey-new">
    <input type="hidden" autocomplete="username">
    <label>Dein Passwort
      <input name="password" type="password" autocomplete="current-password" required>
    </label>
    <div class="notes-row"><button data-icon="plus">Passkey hinzufügen</button></div>
  </div>
  <p class="passkey-state" role="status"></p>`

const day = (time: string) => new Date(time).toLocaleDateString('de-DE')

/** Shows, adds and removes the player's own passkeys, in the game and in the admin area. */
export function passkeyForm(): HTMLFormElement {
  const form = document.createElement('form')
  form.className = 'passkeys'
  form.innerHTML = FORM
  const find = <T extends HTMLElement>(selector: string) =>
      form.querySelector<T>(selector)!,
    password = find<HTMLInputElement>('[name=password]'),
    say = (text: string) => {
      const state = find('.passkey-state')
      state.textContent = text
      state.scrollIntoView({ block: 'nearest' })
    }

  const attempt = async (work: () => Promise<Passkey[]>, done: string) => {
    const buttons = form.querySelectorAll('button')
    for (const button of buttons) button.disabled = true
    say('Einen Moment ...')
    try {
      show(await work())
      say(done)
    } catch (error) {
      say((error as Error).message)
    }
    for (const button of buttons) button.disabled = false
  }
  const show = (all: Passkey[]) => find('ol').replaceChildren(...all.map(row))
  const row = (passkey: Passkey) => {
    const item = document.createElement('li'),
      text = document.createElement('span'),
      when = document.createElement('small'),
      remove = document.createElement('button')
    when.textContent = `seit ${day(passkey.createdAt)}, ${passkey.usedAt ? `zuletzt benutzt ${day(passkey.usedAt)}` : 'noch nicht benutzt'}`
    text.append(passkey.name, when)
    remove.type = 'button'
    remove.dataset.icon = 'trash'
    remove.textContent = 'Entfernen'
    remove.onclick = () =>
      attempt(
        () => passkeys.remove(passkey.id),
        'Der Passkey ist entfernt. Lösche ihn auch in den Passwörtern deines Geräts.',
      )
    item.append(text, remove)
    return item
  }

  form.onsubmit = (event) => {
    event.preventDefault()
    void attempt(async () => {
      const all = await passkeys.add(password.value)
      password.value = ''
      return all
    }, 'Der Passkey ist da. Damit kannst du dich ab jetzt anmelden.')
  }
  find<HTMLInputElement>('[autocomplete=username]').value =
    session.account?.name ?? ''
  if (!canUsePasskeys()) {
    find('.passkey-new').remove()
    find('.passkey-state').textContent =
      'Dieser Browser kann keinen Passkey hinzufügen.'
  }
  passkeys.list().then(show, (error: Error) => say(error.message))
  return form
}
