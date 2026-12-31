import { sheet } from '../sheet'
import {
  type Account,
  becomeAdmin,
  changePassword,
  deleteAccount,
  type Role,
  ROLES,
  session,
  signOut,
  type User,
  users,
} from './account'
import { canUsePasskeys, type Passkey, passkeys } from './passkey'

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
    <button type="button" class="account-users" hidden>Spieler verwalten</button>
    <button type="button" class="account-leave">Abmelden</button>
    <button type="button" class="notes-close">Schließen</button>
  </div>
  <p class="notes-state" role="status"></p>
  <details class="account-passkeys">
    <summary>Passkeys</summary>
    <p>Mit einem Passkey meldest du dich mit Finger, Gesicht oder der PIN deines Geräts an, ohne Passwort. Dein Finger und dein Gesicht verlassen das Gerät nicht.</p>
    <ol></ol>
    <form>
      <input type="hidden" autocomplete="username">
      <label>Dein Passwort
        <input type="password" autocomplete="current-password" required>
      </label>
      <div class="notes-row"><button>Passkey hinzufügen</button></div>
    </form>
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

const USERS = `
  <h2>Spieler</h2>
  <form>
    <label>Name suchen
      <input type="search" autocomplete="off" spellcheck="false">
    </label>
  </form>
  <label class="users-open" hidden><input type="checkbox"> Neue Konten erlauben</label>
  <p class="notes-state" role="status"></p>
  <ol></ol>
  <div class="notes-row">
    <button type="button" class="users-more" hidden>Mehr zeigen</button>
    <button type="button" class="notes-close">Schließen</button>
  </div>`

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
  manage.onclick = () => openUsers(account)

  const leave = find<HTMLButtonElement>('.account-leave')
  leave.onclick = () =>
    attempt(leave, say, async () => {
      await farewell.save()
      await signOut()
      farewell.end()
      location.reload()
    })

  const list = find('.account-passkeys ol')
  const showPasskeys = (all: Passkey[]) =>
    list.replaceChildren(
      ...all.map((passkey) => {
        const item = document.createElement('li'),
          when = document.createElement('small'),
          row = document.createElement('div'),
          remove = document.createElement('button')
        when.textContent = `seit ${day(passkey.createdAt)}, ${passkey.usedAt ? `zuletzt benutzt ${day(passkey.usedAt)}` : 'noch nicht benutzt'}`
        remove.type = 'button'
        remove.textContent = 'Entfernen'
        remove.onclick = () =>
          attempt(remove, say, async () => {
            showPasskeys(await passkeys.remove(passkey.id))
            say(
              'Der Passkey ist entfernt. Lösche ihn auch in den Passwörtern deines Geräts.',
            )
          })
        row.className = 'notes-row'
        row.append(remove)
        item.append(passkey.name, when, row)
        return item
      }),
    )
  const [owner, proof] = submit('.account-passkeys form', async () => {
    showPasskeys(await passkeys.add(proof.value))
    proof.value = ''
    say('Der Passkey ist da. Damit kannst du dich ab jetzt anmelden.')
  })
  owner.value = account.name
  find('.account-passkeys form').hidden = !canUsePasskeys()
  find<HTMLDetailsElement>('.account-passkeys').ontoggle = () =>
    void passkeys
      .list()
      .then(showPasskeys, (error: Error) => say(error.message))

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

const day = (date: string) => new Date(date).toLocaleDateString('de-DE')

function openUsers(self: Account) {
  const { panel, say, find } = sheet('Spieler verwalten', USERS, closeAccount),
    search = find<HTMLInputElement>('input[type=search]'),
    list = find('ol'),
    more = find<HTMLButtonElement>('.users-more'),
    box = find<HTMLInputElement>('.users-open input')
  let request = 0

  const load = async (from: number) => {
    const mine = ++request
    try {
      const found = await users.list(search.value, from)
      // Meanwhile something else was searched.
      if (mine !== request) return
      if (!from) list.replaceChildren()
      list.append(...found.users.map(entry))
      more.hidden = list.childElementCount >= found.total
      say(`${found.total} ${found.total === 1 ? 'Konto' : 'Konten'}`)
    } catch (error) {
      say((error as Error).message)
    }
  }

  const entry = (user: User) => {
    const item = document.createElement('li'),
      title = document.createElement('strong'),
      facts = document.createElement('small'),
      row = document.createElement('div')
    row.className = 'notes-row'
    title.textContent = user.name
    const tell = () =>
      (facts.textContent = [
        ROLES[user.role],
        ...(user.blocked ? ['gesperrt'] : []),
        `dabei seit ${day(user.createdAt)}`,
        `zuletzt da ${day(user.seenAt)}`,
      ].join(' · '))
    const button = (text: string, work: (it: HTMLButtonElement) => unknown) => {
      const it = document.createElement('button')
      it.type = 'button'
      it.textContent = text
      it.onclick = () => work(it)
      row.append(it)
      return it
    }
    tell()
    item.append(title, facts)
    if (user.id === self.id) return item
    item.append(row)

    if (self.role === 'admin' || user.role === 'player') {
      const verb = () => (user.blocked ? 'Entsperren' : 'Sperren')
      button(verb(), (it) =>
        attempt(it, say, async () => {
          await users.block(user.id, !user.blocked)
          user.blocked = !user.blocked
          it.textContent = verb()
          tell()
        }),
      )
    }
    if (self.role !== 'admin') return item

    const roles = document.createElement('select')
    roles.setAttribute('aria-label', `Rolle von ${user.name}`)
    for (const role of Object.keys(ROLES) as Role[])
      roles.add(new Option(ROLES[role], role))
    roles.value = user.role
    roles.onchange = async () => {
      try {
        await users.setRole(user.id, roles.value as Role)
        user.role = roles.value as Role
        say(`${user.name} ist jetzt ${ROLES[user.role]}.`)
      } catch (error) {
        roles.value = user.role
        say((error as Error).message)
      }
      tell()
    }
    row.append(roles)

    /** Runs only when it is pressed twice. */
    const twice = (text: string, work: () => Promise<void>) => {
      let sure = false
      button(text, (it) => {
        if (sure) return attempt(it, say, work)
        sure = true
        it.textContent = 'Wirklich?'
        setTimeout(() => {
          sure = false
          it.textContent = text
        }, 4000)
      })
    }
    twice('Neues Passwort', async () => {
      const password = await users.newPassword(user.id),
        shown = document.createElement('p')
      shown.textContent = `Neues Passwort für ${user.name}: ${password}\nGib es weiter. Es wird nur dieses Mal gezeigt.`
      item.querySelector('p')?.remove()
      item.append(shown)
    })
    twice('Löschen', async () => {
      await users.remove(user.id)
      item.remove()
      say(`${user.name} ist gelöscht.`)
    })
    return item
  }

  find('.users-open').hidden = self.role !== 'admin'
  box.checked = session.registration
  box.onchange = async () => {
    try {
      await users.openRegistration(box.checked)
      say(
        box.checked
          ? 'Neue Konten sind erlaubt.'
          : 'Neue Konten sind nicht mehr möglich.',
      )
    } catch (error) {
      box.checked = !box.checked
      say((error as Error).message)
    }
  }
  let typing: ReturnType<typeof setTimeout>
  search.oninput = () => {
    clearTimeout(typing)
    typing = setTimeout(() => void load(0), 300)
  }
  find<HTMLFormElement>('form').onsubmit = (event) => {
    event.preventDefault()
    void load(0)
  }
  more.onclick = () => load(list.childElementCount)
  show(panel)
  void load(0)
}
