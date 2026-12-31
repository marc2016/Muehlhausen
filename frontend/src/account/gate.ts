import { sheet } from '../sheet'
import { register, session, signIn } from './account'
import { canUsePasskeys, signInWithPasskey } from './passkey'

const FORM = `
  <form>
    <h2></h2>
    <label>Name
      <input name="name" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required>
    </label>
    <label>Passwort
      <input name="password" type="password" required>
    </label>
    <p class="gate-privacy" hidden>Gespeichert werden dein Name, dein Passwort in
      unlesbarer Form, dein Spielstand und wann du zuletzt da warst. Ein Cookie hält dich
      angemeldet. Mit dem Konto löschst du alles.</p>
    <div class="notes-row">
      <button></button>
      <button type="button" class="gate-other"></button>
      <button type="button" class="notes-close">Zurück</button>
    </div>
    <div class="notes-row gate-passkey">
      <button type="button">Mit Passkey anmelden</button>
    </div>
    <p class="notes-state" role="status"></p>
  </form>`

/** Asks who wants to play, and calls `entered` once they are signed in. */
export function openGate(entered: () => void, closed: () => void) {
  const close = () => {
    panel.remove()
    closed()
  }
  const { panel, say, find } = sheet('Anmeldung', FORM, close),
    form = find<HTMLFormElement>('form'),
    name = find<HTMLInputElement>('[name=name]'),
    password = find<HTMLInputElement>('[name=password]'),
    send = find<HTMLButtonElement>('.notes-row button'),
    other = find<HTMLButtonElement>('.gate-other'),
    passkey = find<HTMLButtonElement>('.gate-passkey button')
  panel.classList.add('gate')
  let isNew = false
  const turn = (to: boolean) => {
    isNew = to
    find('h2').textContent = isNew ? 'Neues Konto' : 'Anmelden'
    send.textContent = isNew ? 'Konto anlegen' : 'Anmelden'
    other.textContent = isNew ? 'Ich habe ein Konto' : 'Neues Konto'
    password.autocomplete = isNew ? 'new-password' : 'current-password'
    password.minLength = isNew ? 8 : 0
    find('.gate-privacy').hidden = !isNew
    find('.gate-passkey').hidden = isNew || !canUsePasskeys()
    say(
      isNew || session.registration
        ? ''
        : 'Neue Konten sind gerade nicht möglich.',
    )
  }
  other.hidden = !session.registration
  other.onclick = () => {
    turn(!isNew)
    name.focus()
  }
  const enter = async (work: () => Promise<void>) => {
    send.disabled = passkey.disabled = true
    say('Einen Moment ...')
    try {
      await work()
      panel.remove()
      entered()
    } catch (error) {
      say((error as Error).message)
      send.disabled = passkey.disabled = false
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    void enter(() => (isNew ? register : signIn)(name.value, password.value))
  }
  passkey.onclick = () => enter(signInWithPasskey)
  turn(false)
  document.body.append(panel)
  name.focus()
}
