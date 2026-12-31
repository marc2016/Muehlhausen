import { session } from '../account/account'
import { api, type MailState } from './api'
import { attempt, button, card, confirmed, field, h, moment } from './dom'

const MISSING: Record<string, string> = {
  url: 'die Adresse des Spiels',
  host: 'der Mailserver',
  from: 'der Absender',
}
/** What is missing, as part of a sentence. */
const missing = (state: MailState) =>
  new Intl.ListFormat('de').format(state.missing.map((it) => MISSING[it] ?? it))

/** Leads to the form when the server cannot send mails yet. */
export const setUpFirst = (state: MailState) =>
  card(
    'E-Mails sind noch nicht eingerichtet',
    h('p', {}, `Es fehlt noch: ${missing(state)}.`),
    h(
      'p',
      {},
      h(
        'a',
        { href: '#einstellungen' },
        'Mailserver in den Einstellungen eintragen',
      ),
    ),
  )

/** The mail server: its settings, and a mail to try them. */
export function mailServer(state: MailState) {
  const place = h('div', {})
  const show = (now: MailState, done = '') => {
    session.mail = now.ready
    place.replaceChildren(content(now, show, done))
  }
  show(state)
  return place
}

function content(
  state: MailState,
  show: (now: MailState, done: string) => void,
  done: string,
) {
  const { settings } = state
  return card(
    'E-Mail-Server',
    h(
      'p',
      {},
      state.ready
        ? 'Über dieses Postfach verschickt der Server E-Mails.'
        : `Trage das Postfach ein, über das der Server E-Mails verschickt. Es fehlt noch: ${missing(state)}.`,
    ),
    form(state, show),
    h('p', { className: 'result', role: 'status' }, done),
    state.lastFailure &&
      h(
        'p',
        { className: 'result' },
        `Letzter Fehler, ${moment(state.lastFailure.at)}: ${state.lastFailure.error}`,
      ),
    state.ready && test(),
    h(
      'p',
      { className: 'empty' },
      state.stored
        ? 'Diese Einstellungen gelten anstelle derer in der Datei .env auf deinem Server.'
        : settings.host
          ? 'Diese Einstellungen stehen in der Datei .env auf deinem Server. Sobald du hier speicherst, gilt nur noch, was hier steht.'
          : 'Server, Port und Zugang nennt dir die Hilfe deines Mailanbieters, meist unter „SMTP“.',
    ),
  )
}

function form(state: MailState, show: (now: MailState, done: string) => void) {
  const { settings } = state,
    text = (value: string, more = {}) =>
      h('input', {
        value,
        autocomplete: 'off',
        autocapitalize: 'none',
        spellcheck: false,
        ...more,
      }),
    url = text(settings.publicUrl || location.origin, {
      type: 'url',
      maxLength: 500,
      required: true,
    }),
    host = text(settings.host, {
      placeholder: 'smtp.example.com',
      maxLength: 253,
      required: true,
    }),
    port = h('input', {
      type: 'number',
      min: '1',
      max: '65535',
      value: String(settings.port),
      required: true,
    }),
    tls = h('input', { type: 'checkbox', checked: settings.tls }),
    user = text(settings.user, { maxLength: 254 }),
    password = h('input', {
      type: 'password',
      // Keeps browsers from filling in the password of the admin.
      autocomplete: 'new-password',
      maxLength: 500,
    }),
    from = text(settings.from, {
      placeholder: 'spiel@example.com',
      maxLength: 320,
    }),
    save = h('button', { 'data-icon': 'check' }, 'Speichern')
  return h(
    'form',
    {
      onsubmit: (event: Event) => {
        event.preventDefault()
        void attempt(save, async () =>
          show(
            await api.setMail({
              publicUrl: url.value,
              host: host.value,
              port: port.valueAsNumber,
              tls: tls.checked,
              user: user.value,
              password: password.value,
              from: from.value,
            }),
            'Gespeichert. Die Einstellungen gelten sofort.',
          ),
        )
      },
    },
    h(
      'div',
      { className: 'mail-server' },
      field('Mailserver', host),
      field('Port', port, 'Meist 587 oder 465'),
      field('Benutzer', user, 'Oft die E-Mail-Adresse des Postfachs'),
      field(
        'Passwort',
        password,
        settings.hasPassword
          ? 'Eines ist gespeichert. Leer lassen, um es zu behalten.'
          : 'Manche Anbieter verlangen ein eigenes Passwort für Programme.',
      ),
      field('Absender', from, 'Leer: der Benutzer ist der Absender.'),
      field(
        'Adresse des Spiels',
        url,
        'Damit beginnen die Links in den E-Mails.',
      ),
    ),
    h(
      'label',
      { className: 'choice' },
      tls,
      h(
        'span',
        {},
        h('strong', {}, 'Nur verschlüsselt senden'),
        h(
          'small',
          {},
          'Ohne Haken geht auch das Passwort lesbar durchs Netz. Das ist nur für einen Mailserver auf demselben Rechner gedacht.',
        ),
      ),
    ),
    h(
      'div',
      { className: 'row' },
      save,
      state.stored &&
        button(
          'trash',
          'Entfernen',
          async (it) => {
            if (
              await confirmed(
                'Diese Einstellungen entfernen?',
                'Danach gilt wieder, was in der Datei .env auf deinem Server steht. Steht dort nichts, verschickt der Server keine E-Mails mehr.',
                'Entfernen',
              )
            )
              await attempt(it, async () =>
                show(
                  await api.resetMail(),
                  'Entfernt. Es gilt wieder die Datei .env.',
                ),
              )
          },
          'plain',
        ),
    ),
  )
}

function test() {
  const address = h('input', { type: 'email', required: true }),
    send = h('button', { 'data-icon': 'send' }, 'Testmail senden'),
    result = h('p', { className: 'result', role: 'status' })
  return h(
    'div',
    { className: 'mail-test' },
    h('h3', {}, 'Ausprobieren'),
    h(
      'form',
      {
        className: 'inline',
        onsubmit: (event: Event) => {
          event.preventDefault()
          result.textContent = 'Der Server versucht es gerade ...'
          void attempt(send, async () => {
            try {
              const { error } = await api.testMail(address.value)
              result.textContent = error
                ? `Das ging schief: ${error}`
                : `Der Mailserver hat die E-Mail an ${address.value} angenommen.`
            } catch (error) {
              result.textContent = ''
              throw error
            }
          })
        },
      },
      field('Testen mit der Adresse', address),
      send,
    ),
    result,
    h('small', {}, 'Getestet wird, was gespeichert ist.'),
  )
}
