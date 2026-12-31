import { type Contact, contact, session } from './account'

const FORM = `
  <p class="address-now"></p>
  <label class="check"><input name="news" type="checkbox"> Neuigkeiten aus dem Dorf per
    E-Mail</label>
  <label>Neue Adresse
    <input name="address" type="email" autocomplete="email" maxlength="254" required>
  </label>
  <label>Dein Passwort
    <input name="password" type="password" autocomplete="current-password" required>
  </label>
  <div class="notes-row">
    <button data-icon="mail">Adresse ändern</button>
  </div>
  <p class="address-state" role="status"></p>`

/** Shows and changes the player's own mail address, in the game and in the admin area. */
export function addressForm(): HTMLFormElement {
  const form = document.createElement('form')
  form.innerHTML = FORM
  const find = <T extends HTMLElement>(selector: string) =>
      form.querySelector<T>(selector)!,
    address = find<HTMLInputElement>('[name=address]'),
    password = find<HTMLInputElement>('[name=password]'),
    news = find<HTMLInputElement>('[name=news]'),
    buttons = form.querySelectorAll('button'),
    say = (text: string) => (find('.address-state').textContent = text)

  const show = (now: Contact) => {
    find('.address-now').textContent = now.pending
      ? `Deine Adresse ist ${now.address}. Die neue, ${now.pending}, gilt, sobald du den Link in der E-Mail öffnest.`
      : now.confirmed
        ? `Deine Adresse ist ${now.address}. Sie ist bestätigt.`
        : `Deine Adresse ist ${now.address}. Sie ist noch nicht bestätigt: ${
            session.mail
              ? 'Öffne den Link in der E-Mail. Ist keine angekommen, dann gib die Adresse unten noch einmal ein.'
              : 'Der Server kann noch keine E-Mails verschicken.'
          }`
    news.checked = now.news
  }
  const attempt = async (work: () => Promise<Contact>, done: string) => {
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

  form.onsubmit = (event) => {
    event.preventDefault()
    const to = address.value.trim()
    void attempt(
      async () => {
        const changed = await contact.change(to, password.value)
        address.value = password.value = ''
        return changed
      },
      session.mail
        ? `Eine E-Mail an ${to} ist unterwegs. Öffne den Link darin. Schau auch im Spam-Ordner nach.`
        : 'Die Adresse ist gespeichert.',
    )
  }
  news.onchange = () => {
    const wanted = news.checked
    void attempt(
      () =>
        contact.setNews(wanted).catch((error) => {
          news.checked = !wanted
          throw error
        }),
      wanted ? 'Du bekommst Neuigkeiten.' : 'Du bekommst keine Neuigkeiten.',
    )
  }
  contact.get().then(show, (error: Error) => say(error.message))
  return form
}
