import '@fontsource/press-start-2p'
import '../icons.css'
import './konto.css'

import { ask } from '../account/account'

/** The page for links in mails, and for whoever forgot their password. */

const main = document.createElement('main')
document.querySelector('#konto')!.append(main)

/** Shows a page: its heading, what stands below, and a way back. */
function show(title: string, html: string) {
  main.innerHTML = `<img src="/title/logo.png" alt="Unna-Mühlhausen" width="278" height="124">
    <h1>${title}</h1>${html}<p class="state" role="status"></p>
    <p class="back"><a href="/">Zum Spiel</a></p>`
  const find = <T extends HTMLElement>(selector: string) =>
    main.querySelector<T>(selector)!
  return { find, say: (text: string) => (find('.state').textContent = text) }
}

/** Does something when the form is sent, and says what went wrong. */
function onSend(
  { find, say }: ReturnType<typeof show>,
  work: () => Promise<void>,
) {
  const button = find<HTMLButtonElement>('button')
  find<HTMLFormElement>('form').onsubmit = async (event) => {
    event.preventDefault()
    button.disabled = true
    say('Einen Moment ...')
    try {
      await work()
    } catch (error) {
      say((error as Error).message)
      button.disabled = false
    }
  }
}

function forgotten() {
  const page = show(
      'Passwort vergessen',
      `<p>Gib deine E-Mail-Adresse oder deinen Spitznamen ein. Wir schicken dir einen
        Link, mit dem du ein neues Passwort setzt.</p>
      <form>
        <label>E-Mail oder Spitzname
          <input autocomplete="username" autocapitalize="none" spellcheck="false"
            maxlength="254" required>
        </label>
        <button data-icon="mail">Link schicken</button>
      </form>`,
    ),
    who = page.find<HTMLInputElement>('input')
  onSend(page, async () => {
    await ask('POST', 'account/forgotten', { who: who.value })
    show(
      'Schau in dein Postfach',
      `<p>Wenn es dieses Konto gibt und eine bestätigte E-Mail-Adresse dazu, ist der Link
        jetzt unterwegs. Er gilt eine Stunde.</p>
      <p>Nichts angekommen? Schau im Spam-Ordner nach. Ist deine Adresse nicht bestätigt, kann dir
        ein Admin ein neues Passwort geben.</p>`,
    )
  })
  who.focus()
}

function newPassword(token: string) {
  const page = show(
      'Neues Passwort',
      `<form>
        <label>Neues Passwort
          <input type="password" autocomplete="new-password" minlength="8" required>
        </label>
        <p>Mindestens 8 Zeichen. Danach meldest du dich auf allen Geräten neu an.</p>
        <button data-icon="key">Passwort setzen</button>
      </form>
      <p class="back"><a href="/konto/">Neuen Link anfordern</a></p>`,
    ),
    password = page.find<HTMLInputElement>('input')
  onSend(page, async () => {
    const { name } = await ask<{ name: string }>('POST', 'account/reset', {
      token,
      password: password.value,
    })
    show(
      'Das Passwort ist geändert',
      `<p>Melde dich jetzt als <strong></strong> mit dem neuen Passwort an.</p>`,
    ).find('strong').textContent = name
  })
  password.focus()
}

/** The programs that check mails open links too, so these want a press of a button. */
function press(
  title: string,
  text: string,
  verb: string,
  work: () => Promise<string>,
) {
  const page = show(
    title,
    `<p>${text}</p><form><button data-icon="check">${verb}</button></form>`,
  )
  onSend(page, async () => {
    const done = await work()
    page.find('form').remove()
    page.say(done)
  })
}

function open() {
  const [purpose, token = ''] = location.hash.slice(1).split('=')
  if (purpose === 'passwort') newPassword(token)
  else if (purpose === 'adresse')
    press(
      'Adresse bestätigen',
      'Danach gehört diese E-Mail-Adresse zu deinem Konto.',
      'Bestätigen',
      async () => {
        const { address } = await ask<{ address: string }>(
          'POST',
          'account/address/confirm',
          { token },
        )
        return `${address} ist bestätigt.`
      },
    )
  else if (purpose === 'neuigkeiten')
    press(
      'Keine Neuigkeiten mehr',
      'Du bekommst dann keine Neuigkeiten mehr per E-Mail. Dein Konto bleibt.',
      'Abbestellen',
      async () => {
        await ask('POST', 'account/news/end', { token })
        return 'Erledigt. Im Spiel kannst du sie unter Tasche, Konto wieder bestellen.'
      },
    )
  else forgotten()
  // The secret in the address shall not stay in the history.
  if (token) history.replaceState(null, '', location.pathname)
}
addEventListener('hashchange', () => location.hash && open())
open()
