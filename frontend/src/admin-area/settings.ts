import { changePassword, session, users } from '../account/account'
import { addressForm } from '../account/address'
import { passkeyForm } from '../account/passkey-form'
import { api, type MailState } from './api'
import { attempt, card, field, fill, h, moment, toast } from './dom'
import { missing } from './mails'
import type { Page } from './main'

export const showSettings: Page = (place) => {
  const mail = h('div', {})
  place.append(registration(), mail, account())
  void fill(mail, api.mail, (state) => [
    state.ready ? mailCard(state) : missing(state),
  ])
}

function registration() {
  const box = h('input', { type: 'checkbox', checked: session.registration })
  box.onchange = async () => {
    const open = box.checked
    const ok = await attempt(
      null,
      () => users.openRegistration(open),
      open ? 'Neue Konten sind erlaubt.' : 'Neue Konten sind gestoppt.',
    )
    if (!ok) box.checked = !open
  }
  return card(
    'Registrierung',
    h(
      'label',
      { className: 'choice' },
      box,
      h(
        'span',
        {},
        h('strong', {}, 'Neue Konten erlauben'),
        h(
          'small',
          {},
          'Ohne Haken kann sich niemand neu registrieren. Wer schon ein Konto hat, spielt weiter.',
        ),
      ),
    ),
  )
}

function mailCard(state: MailState) {
  const address = h('input', { type: 'email', required: true }),
    send = h('button', { 'data-icon': 'send' }, 'Testmail senden'),
    result = h('p', { className: 'result', role: 'status' }),
    fact = (label: string, value: string) =>
      h('div', {}, h('dt', {}, label), h('dd', {}, value))
  return card(
    'E-Mail-Versand',
    h(
      'dl',
      {},
      fact('Server', state.host!),
      fact('Absender', state.from!),
      fact('Links führen zu', state.publicUrl),
      state.lastFailure &&
        fact(
          'Letzter Fehler',
          `${moment(state.lastFailure.at)}: ${state.lastFailure.error}`,
        ),
    ),
    h(
      'form',
      {
        className: 'inline',
        onsubmit: (event: Event) => {
          event.preventDefault()
          result.textContent = 'Der Server versucht es gerade ...'
          void attempt(send, async () => {
            result.textContent = ''
            const { error } = await api.testMail(address.value)
            result.textContent = error
              ? `Das ging schief: ${error}`
              : `Der Mailserver hat die E-Mail an ${address.value} angenommen.`
          })
        },
      },
      field('Testen mit der Adresse', address),
      send,
    ),
    result,
    h(
      'p',
      { className: 'empty' },
      'Diese Einstellungen stehen in der Datei .env auf deinem Server.',
    ),
  )
}

function account() {
  const old = h('input', {
      type: 'password',
      autocomplete: 'current-password',
      required: true,
    }),
    fresh = h('input', {
      type: 'password',
      autocomplete: 'new-password',
      minLength: 8,
      required: true,
    }),
    send = h(
      'button',
      { className: 'plain', 'data-icon': 'key' },
      'Passwort ändern',
    )
  return h(
    'div',
    { className: 'two' },
    card('Deine E-Mail-Adresse', addressForm()),
    card(
      'Dein Passwort',
      h(
        'form',
        {
          onsubmit: (event: Event) => {
            event.preventDefault()
            void attempt(send, async () => {
              await changePassword(old.value, fresh.value)
              old.value = fresh.value = ''
              toast(
                'Geändert. Andere Geräte sind abgemeldet, deine Passkeys gelten weiter.',
              )
            })
          },
        },
        field('Jetziges Passwort', old),
        field('Neues Passwort', fresh, 'Mindestens 8 Zeichen'),
        send,
      ),
    ),
    card('Deine Passkeys', passkeyForm()),
  )
}
