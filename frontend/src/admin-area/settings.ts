import { changePassword, session, users } from '../account/account'
import { addressForm } from '../account/address'
import { passkeyForm } from '../account/passkey-form'
import { api } from './api'
import { attempt, card, field, fill, h, toast } from './dom'
import { mailServer } from './mail-server'
import type { Page } from './main'

export const showSettings: Page = (place) => {
  const mail = h('div', {})
  place.append(registration(), mail, account())
  void fill(mail, api.mail, (state) => [mailServer(state)])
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
