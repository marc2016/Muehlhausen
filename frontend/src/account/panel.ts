import { allApps } from '../phone/apps'
import { onPhone } from '../phone/case'
import { openArea } from '../admin/area'
import { sheet } from '../sheet'
import { addressForm } from './address'
import {
  type Account,
  becomeAdmin,
  changePassword,
  deleteAccount,
  ROLES,
  session,
  signOut,
} from './account'
import { passkeyForm } from './passkey-form'

const ACCOUNT = `
  <h2></h2>
  <p class="account-role"></p>
  <div class="notes-row">
    <button type="button" class="account-menu" hidden data-icon="shield">Admin-Menü</button>
    <button type="button" class="account-users" hidden data-icon="gear">Admin-Bereich</button>
    <button type="button" class="account-title" data-icon="undo">Zum Titelbild</button>
    <button type="button" class="account-leave" data-icon="logout">Abmelden</button>
  </div>
  <p class="notes-state" role="status"></p>
  <details class="account-mail">
    <summary>E-Mail-Adresse</summary>
  </details>
  <details class="account-passkeys">
    <summary>Passkeys</summary>
  </details>
  <details>
    <summary>Passwort ändern</summary>
    <form class="account-password">
      <input type="hidden" autocomplete="username">
      <label>Jetziges Passwort
        <input name="old" type="password" autocomplete="current-password" required>
      </label>
      <label>Neues Passwort
        <input name="new" type="password" autocomplete="new-password" minlength="8" required>
      </label>
      <div class="notes-row"><button data-icon="key">Ändern</button></div>
    </form>
  </details>
  <details>
    <summary>Spielstand mit altem Code laden</summary>
    <form class="account-old">
      <p>Er ersetzt deinen jetzigen Spielstand.</p>
      <label>Geheimer Code
        <input autocomplete="off" spellcheck="false" maxlength="24" required>
      </label>
      <div class="notes-row"><button data-icon="load">Laden</button></div>
    </form>
  </details>
  <details class="account-code">
    <summary>Admin werden</summary>
    <form>
      <p>Der Code steht auf dem Server in der Datei .env.</p>
      <label>Admin-Code
        <input type="password" autocomplete="off" required>
      </label>
      <div class="notes-row"><button data-icon="shield">Admin werden</button></div>
    </form>
  </details>
  <details>
    <summary>Konto löschen</summary>
    <form class="account-delete">
      <p>Dein Konto und dein Spielstand werden endgültig gelöscht.</p>
      <label>Passwort
        <input type="password" autocomplete="current-password" required>
      </label>
      <div class="notes-row"><button data-icon="trash">Endgültig löschen</button></div>
    </form>
  </details>`

/** What the running game does for the account. */
export interface Saving {
  /** Loads the game with this old code and returns what to tell the player. */
  load(code: string): Promise<string>
  /** Sends the game to the server. */
  save(): Promise<void>
  /** Forgets the game in this browser. */
  end(): void
}

/** Was the game opened to enter the admin code? */
export const wantsAdmin = () =>
  location.hash === '#admin' &&
  !!session.account &&
  session.account.role !== 'admin'

/** Puts the phone away if it shows the account. */
let leave = () => {}
export const closeAccount = () => leave()

/** Tells on the phone where the game is kept without an account. */
export function openNoAccount() {
  const page = document.createElement('div'),
    text = document.createElement('p')
  page.className = 'phone-page'
  text.textContent =
    'Du spielst ohne Konto. Der Spielstand liegt nur in diesem Browser.'
  page.append(text)
  leave = onPhone('Konto', page)
}

/** Shows the player's own account on the phone. */
export function openAccount(account: Account, saving: Saving) {
  const { panel, say: write, find } = sheet('Konto', ACCOUNT, closeAccount)
  const say = (text: string) => {
    write(text)
    // The forms further down push it off the screen.
    if (text) find('.notes-state').scrollIntoView({ block: 'nearest' })
  }
  const submit = (selector: string, work: () => Promise<void>) => {
    const form = find<HTMLFormElement>(selector)
    form.onsubmit = (event) => {
      event.preventDefault()
      attempt(form.querySelector('button')!, say, work)
    }
    return [...form.querySelectorAll<HTMLInputElement>('input')]
  }
  find('h2').textContent = account.name
  find('.account-role').textContent = `Rolle: ${ROLES[account.role]}`

  const admin = find<HTMLDetailsElement>('.account-code')
  admin.hidden = account.role === 'admin'
  admin.open = wantsAdmin()
  const [code] = submit('.account-code form', async () => {
    await becomeAdmin(code.value.trim())
    // The game begins anew with everything an admin has.
    history.replaceState(null, '', location.pathname + location.search)
    location.reload()
  })

  // The game puts it on the phone only for admins.
  const menu = allApps().find(({ id }) => id === 'admin')
  find('.account-menu').hidden = !menu
  find('.account-menu').onclick = () => {
    leave()
    menu?.run()
  }

  const manage = find('.account-users')
  manage.hidden = account.role === 'player'
  manage.onclick = openArea

  const [secret] = submit('.account-old', async () => {
    say('Wird geladen ...')
    say(await saving.load(secret.value))
  })

  find('.account-mail').append(addressForm())
  find('.account-passkeys').append(passkeyForm())

  const title = find<HTMLButtonElement>('.account-title')
  title.onclick = () =>
    attempt(title, say, async () => {
      // Without a connection the game stays in this browser until later.
      await saving.save().catch(() => {})
      location.reload()
    })

  const out = find<HTMLButtonElement>('.account-leave')
  out.onclick = () =>
    attempt(out, say, async () => {
      await saving.save()
      await signOut()
      saving.end()
      location.reload()
    })

  const [name, old, fresh] = submit('.account-password', async () => {
    await changePassword(old.value, fresh.value)
    old.value = fresh.value = ''
    say(
      'Das Passwort ist geändert. Andere Geräte sind abgemeldet, deine Passkeys gelten weiter.',
    )
  })
  name.value = account.name

  const [password] = submit('.account-delete', async () => {
    await deleteAccount(password.value)
    saving.end()
    location.reload()
  })
  leave = onPhone('Konto', panel)
}

/** Does something while its button is off, and says what went wrong. */
async function attempt(
  button: HTMLButtonElement,
  say: (text: string) => void,
  work: () => Promise<void>,
) {
  button.disabled = true
  say('Einen Moment ...')
  try {
    say('')
    await work()
  } catch (error) {
    say((error as Error).message)
  }
  button.disabled = false
}
