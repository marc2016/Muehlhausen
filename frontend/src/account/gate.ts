import { sheet } from '../sheet'
import { addAddress, isReminded, register, session, signIn } from './account'
import { canUsePasskeys, signInWithPasskey } from './passkey'

/** Accounts from before there were addresses are asked for theirs. */
type Step = 'signIn' | 'register' | 'address'

const TEXTS: Record<Step, { title: string; send: string; icon: string }> = {
  signIn: { title: 'Anmelden', send: 'Anmelden', icon: 'login' },
  register: { title: 'Neues Konto', send: 'Konto anlegen', icon: 'friend' },
  address: { title: 'Deine E-Mail', send: 'Weiter zum Spiel', icon: 'check' },
}

const FORM = `
  <form>
    <h2></h2>
    <p class="gate-privacy gate-why" hidden>Jedes Konto braucht jetzt eine E-Mail-Adresse.
      Trage deine einmal ein, dann geht es weiter. Dein Spielstand bleibt.</p>
    <p class="gate-privacy gate-again" hidden>Du bist nicht mehr angemeldet. Melde dich
      bitte neu an. Dein Spielstand ist in diesem Browser gesichert.</p>
    <label class="gate-address">E-Mail
      <input name="address" type="email" autocomplete="email" maxlength="254">
    </label>
    <label class="gate-name"><span></span>
      <input name="name" autocapitalize="none" spellcheck="false">
    </label>
    <label class="gate-password">Passwort
      <input name="password" type="password">
    </label>
    <label class="check gate-news"><input name="news" type="checkbox"> Neuigkeiten aus dem
      Dorf per E-Mail</label>
    <p class="gate-privacy gate-stored" hidden>Gespeichert werden E-Mail-Adresse, Spitzname,
      das Passwort in unlesbarer Form, deine Figur, dein Spielstand, wann du zuletzt da warst und
      30 Tage lang deine Besuche und Anmeldungen.
      Was du im Chat schreibst, wird nicht gespeichert. Ein
      Cookie hält dich angemeldet. Mit dem Konto löschst du alles.</p>
    <div class="notes-row">
      <button></button>
      <button type="button" class="gate-other"></button>
      <button type="button" class="notes-close" data-icon="back">Zurück</button>
    </div>
    <div class="notes-row gate-passkey">
      <button type="button" data-icon="key">Mit Passkey anmelden</button>
    </div>
    <p class="notes-state" role="status"></p>
    <p class="gate-forgotten" hidden><a href="/konto/">Passwort vergessen?</a></p>
  </form>`

/** Is there anything to ask before the game can start? */
export const mustAsk = () => !session.account?.hasAddress

/**
 * Asks who wants to play, and calls `entered` once they are signed in. Returns the
 * window, so that the title can make room for it.
 */
export function openGate(entered: () => void, closed: () => void) {
  const close = () => {
    panel.remove()
    closed()
  }
  const { panel, say, find } = sheet('Anmeldung', FORM, close),
    form = find<HTMLFormElement>('form'),
    name = find<HTMLInputElement>('[name=name]'),
    password = find<HTMLInputElement>('[name=password]'),
    address = find<HTMLInputElement>('[name=address]'),
    news = find<HTMLInputElement>('[name=news]'),
    send = find<HTMLButtonElement>('.notes-row button'),
    other = find<HTMLButtonElement>('.gate-other'),
    passkey = find<HTMLButtonElement>('.gate-passkey button')
  panel.classList.add('gate')
  let step: Step
  const turn = (to: Step) => {
    step = to
    const isNew = step === 'register',
      isAddress = step === 'address'
    find('h2').textContent = TEXTS[step].title
    send.dataset.icon = TEXTS[step].icon
    send.textContent = TEXTS[step].send
    other.dataset.icon = isNew ? 'login' : 'friend'
    other.textContent = isNew ? 'Ich habe ein Konto' : 'Neues Konto'
    other.hidden = isAddress || !session.registration
    find('.gate-name span').textContent = isNew
      ? 'Spitzname'
      : 'E-Mail oder Spitzname'
    name.setAttribute('autocomplete', isNew ? 'nickname' : 'username')
    name.maxLength = isNew ? 20 : 254
    password.autocomplete = isNew ? 'new-password' : 'current-password'
    password.minLength = isNew ? 8 : 0
    // What is not shown must not stop the form.
    name.required = password.required = !isAddress
    address.required = isNew || isAddress
    find('.gate-name').hidden = find('.gate-password').hidden = isAddress
    find('.gate-address').hidden = find('.gate-news').hidden =
      !isNew && !isAddress
    find('.gate-stored').hidden = !isNew
    find('.gate-why').hidden = !isAddress
    find('.gate-again').hidden = step !== 'signIn' || !isReminded()
    find('.gate-passkey').hidden = step !== 'signIn' || !canUsePasskeys()
    find('.gate-forgotten').hidden = step !== 'signIn' || !session.mail
    say(
      step !== 'signIn' || session.registration
        ? ''
        : 'Neue Konten sind gerade nicht möglich.',
    )
    // Not at once: the Enter that opened this would send the empty form.
    setTimeout(() => (step === 'signIn' ? name : address).focus())
  }
  other.onclick = () => turn(step === 'register' ? 'signIn' : 'register')
  const enter = async (work: () => Promise<void>) => {
    send.disabled = passkey.disabled = true
    say('Einen Moment ...')
    try {
      await work()
      if (mustAsk()) turn('address')
      else {
        panel.remove()
        entered()
        return
      }
    } catch (error) {
      say((error as Error).message)
    }
    send.disabled = passkey.disabled = false
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    void enter(() => {
      if (step === 'register')
        return register(
          name.value,
          password.value,
          address.value.trim(),
          news.checked,
        )
      if (step === 'signIn') return signIn(name.value, password.value)
      return addAddress(address.value.trim(), news.checked)
    })
  }
  passkey.onclick = () => enter(signInWithPasskey)
  document.body.append(panel)
  turn(session.account ? 'address' : 'signIn')
  return panel
}
