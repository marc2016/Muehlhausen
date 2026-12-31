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
  <form class="account-code" hidden>
    <label>Admin-Code
      <input type="password" autocomplete="off" required>
    </label>
    <div class="notes-row"><button>Admin werden</button></div>
  </form>
  <div class="notes-row">
    <button type="button" class="account-users" hidden>Admin-Bereich</button>
    <button type="button" class="account-leave">Abmelden</button>
    <button type="button" class="notes-close">Schließen</button>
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
      <div class="notes-row"><button>Ändern</button></div>
    </form>
  </details>
  <details>
    <summary>Konto löschen</summary>
    <form class="account-delete">
      <p>Dein Konto und dein Spielstand werden endgültig gelöscht.</p>
      <label>Passwort
        <input type="password" autocomplete="current-password" required>
      </label>
      <div class="notes-row"><button>Endgültig löschen</button></div>
    </form>
  </details>`

/** What the running game does before the player goes. */
export interface Farewell {
  /** Sends the game to the server. */
  save(): Promise<void>
  /** Forgets the game in this browser. */
  end(): void
}

/** Does the player still have to enter the admin code? */
export const wantsAdmin = () =>
  location.hash === '#admin' &&
  !!session.account &&
  session.account.role !== 'admin'

let open: HTMLElement | undefined

function show(panel: HTMLElement) {
  open?.remove()
  open = panel
  document.body.append(panel)
}

export function closeAccount() {
  open?.remove()
  open = undefined
}

/** Shows the player's own account. */
export function openAccount(account: Account, farewell: Farewell) {
  const { panel, say, find } = sheet('Konto', ACCOUNT, closeAccount)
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

  find('.account-code').hidden = !wantsAdmin()
  const [code] = submit('.account-code', async () => {
    await becomeAdmin(code.value.trim())
    // The game begins anew with everything an admin has.
    history.replaceState(null, '', location.pathname + location.search)
    location.reload()
  })

  const manage = find('.account-users')
  manage.hidden = account.role === 'player'
  // The game goes on in its own tab.
  manage.onclick = () => window.open('/admin/', 'muehlhausen-admin')

  find('.account-mail').append(addressForm())
  find('.account-passkeys').append(passkeyForm())

  const leave = find<HTMLButtonElement>('.account-leave')
  leave.onclick = () =>
    attempt(leave, say, async () => {
      await farewell.save()
      await signOut()
      farewell.end()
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
    farewell.end()
    location.reload()
  })
  show(panel)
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
