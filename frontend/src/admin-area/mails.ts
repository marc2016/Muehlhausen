import { session, type User, users } from '../account/account'
import { api, type Audience, type Letter, type MailState } from './api'
import {
  attempt,
  button,
  card,
  confirmed,
  count,
  field,
  fill,
  h,
  moment,
  toast,
} from './dom'
import type { Page } from './main'

/** Whom the player's page wants to write to. */
let wanted: Pick<User, 'id' | 'name'> | undefined

export function openLetterTo(user: User) {
  wanted = user
  location.hash = '#mails'
}

const REFRESH = 3000

export const showMails: Page = (place) => {
  const top = h('div', {}),
    history = h('div', { className: 'letters' }),
    more = button('down', 'Ältere zeigen', () => older(), 'plain')
  place.append(top, card('Verschickt', history, more))
  more.hidden = true
  let timer: ReturnType<typeof setTimeout>,
    last: number | undefined,
    isLeft = false

  const load = () =>
    fill(
      history,
      () => api.letters(),
      (letters) => {
        clearTimeout(timer)
        more.hidden = letters.length < 50
        last = letters.at(-1)?.id
        // Those that are on their way change soon.
        if (!isLeft && letters.some((letter) => letter.open))
          timer = setTimeout(() => {
            // What is being read is not closed.
            if (history.querySelector('details[open]'))
              timer = setTimeout(load, REFRESH)
            else void load()
          }, REFRESH)
        return letters.length
          ? letters.map((letter) => entry(letter, load))
          : [
              h(
                'p',
                { className: 'empty' },
                'Noch keine. Automatische E-Mails, zum Beispiel für ein vergessenes Passwort, stehen hier nicht.',
              ),
            ]
      },
    )
  const older = () =>
    attempt(more, async () => {
      const letters = await api.letters(last)
      history.append(...letters.map((letter) => entry(letter, load)))
      last = letters.at(-1)?.id ?? last
      more.hidden = letters.length < 50
    })
  void fill(top, api.mail, (state) =>
    state.ready ? [compose(state, load)] : [missing(state)],
  )
  void load()
  return () => {
    isLeft = true
    clearTimeout(timer)
  }
}

/** What to do so that the server can send mails. */
export const missing = (state: MailState) =>
  card(
    'E-Mails sind noch nicht eingerichtet',
    h(
      'p',
      {},
      'Der Server braucht ein Postfach, über das er verschickt. Trage die Zugangsdaten in die Datei .env auf deinem Server ein und starte dort sh update.sh.',
    ),
    h('p', {}, 'Das fehlt noch oder stimmt nicht:'),
    h(
      'ul',
      { className: 'settings' },
      ...state.missing.map((name) => h('li', {}, h('code', {}, name))),
    ),
  )

function compose(state: MailState, sent: () => void) {
  const radio = (value: Audience, title: string, hint: string) =>
      h(
        'label',
        { className: 'choice' },
        h('input', { type: 'radio', name: 'audience', value }),
        h('span', {}, h('strong', {}, title), h('small', {}, hint)),
      ),
    choices = h(
      'fieldset',
      {},
      h('legend', {}, 'An wen?'),
      radio('one', 'Einen Spieler', 'Eine persönliche Nachricht'),
      radio(
        'news',
        'Alle, die Neuigkeiten möchten',
        `${count(state.news, 'Spieler', 'Spieler')}, mit Link zum Abbestellen`,
      ),
      radio(
        'all',
        'Alle mit bestätigter E-Mail',
        `${count(state.all, 'Spieler', 'Spieler')}, nur für Wichtiges zum Konto oder Server`,
      ),
    ),
    subject = h('input', { maxLength: 150, required: true }),
    text = h('textarea', { rows: 9, maxLength: 10_000, required: true }),
    preview = h('div', { className: 'preview' }),
    send = h('button', { 'data-icon': 'send' }, 'Senden')
  let to = wanted
  wanted = undefined

  const found = h('ul', { className: 'found' }),
    search = h('input', {
      type: 'search',
      autocomplete: 'off',
      spellcheck: false,
      placeholder: 'Spitzname suchen',
    }),
    person = h('div', { className: 'person' }, field('Spieler', search), found)
  let request = 0
  search.oninput = async () => {
    to = undefined
    paint()
    const mine = ++request
    try {
      const answer = await users.list({
        search: search.value,
        state: 'address',
      })
      if (mine !== request) return
      found.replaceChildren(
        ...answer.users.slice(0, 6).map((user) =>
          h(
            'li',
            {},
            button(
              'person',
              user.name,
              () => {
                to = user
                search.value = user.name
                found.replaceChildren()
                paint()
              },
              'plain',
            ),
          ),
        ),
        ...(answer.users.length
          ? []
          : [h('li', {}, 'Niemand mit bestätigter E-Mail heißt so.')]),
      )
    } catch (error) {
      toast((error as Error).message, true)
    }
  }

  const audience = () =>
    choices.querySelector<HTMLInputElement>(':checked')!.value as Audience
  const paint = () => {
    person.hidden = audience() !== 'one'
    preview.replaceChildren(
      h('strong', {}, subject.value || 'Betreff'),
      h(
        'p',
        {},
        (text.value || 'Hier steht dein Text.').replaceAll(
          '{name}',
          to?.name ?? 'Anna',
        ),
      ),
      h(
        'small',
        {},
        audience() === 'news'
          ? 'Du bekommst diese Mail, weil du Neuigkeiten aus Mühlhausen möchtest. Keine Neuigkeiten mehr'
          : 'Du bekommst diese Mail, weil du ein Konto beim Spiel Mühlhausen hast.',
      ),
    )
  }
  choices.querySelector<HTMLInputElement>(
    `[value=${to ? 'one' : 'news'}]`,
  )!.checked = true
  if (to) search.value = to.name
  choices.onchange = subject.oninput = text.oninput = paint
  paint()

  const form = h(
    'form',
    {
      onsubmit: async (event: Event) => {
        event.preventDefault()
        const who = audience()
        if (who === 'one' && !to)
          return toast('Wähle erst einen Spieler aus der Liste.', true)
        const many = who === 'news' ? state.news : state.all
        if (
          who !== 'one' &&
          !(await confirmed(
            `An ${count(many, 'Spieler', 'Spieler')} senden?`,
            'Verschickte E-Mails lassen sich nicht zurückholen.',
            'Jetzt senden',
            'send',
          ))
        )
          return
        const ok = await attempt(
          send,
          () =>
            api.write({
              subject: subject.value,
              text: text.value,
              audience: who,
              account: who === 'one' ? to!.id : undefined,
            }),
          'Die E-Mail ist unterwegs.',
        )
        if (!ok) return
        subject.value = text.value = ''
        paint()
        sent()
      },
    },
    choices,
    person,
    field('Betreff', subject),
    field(
      'Text',
      text,
      'Für {name} setzt der Server den Namen des Spielers ein.',
    ),
    send,
  )
  return h(
    'section',
    { className: 'card' },
    h('h2', {}, 'E-Mail schreiben'),
    h(
      'div',
      { className: 'compose' },
      form,
      h('aside', {}, h('h3', {}, 'So kommt sie an'), preview),
    ),
  )
}

const AUDIENCES: Record<Audience, string> = {
  one: 'an einen Spieler',
  news: 'als Neuigkeit',
  all: 'an alle mit Adresse',
}

function entry(letter: Letter, changed: () => void) {
  const troubles = h('div', {}),
    it = h(
      'details',
      {},
      h(
        'summary',
        {},
        h('strong', {}, letter.subject),
        h(
          'span',
          { className: 'tags' },
          !!letter.sent &&
            h('em', { className: 'good' }, `${letter.sent} verschickt`),
          !!letter.open && h('em', {}, `${letter.open} unterwegs`),
          !!letter.failed &&
            h('em', { className: 'bad' }, `${letter.failed} gescheitert`),
        ),
        h(
          'small',
          {},
          `${moment(letter.at)}, ${AUDIENCES[letter.audience]}${letter.author ? `, von ${letter.author}` : ''}`,
        ),
      ),
      h('p', { className: 'text' }, letter.text),
      troubles,
    )
  it.ontoggle = () => {
    if (!it.open || (!letter.open && !letter.failed)) return
    void fill(
      troubles,
      () => api.troubles(letter.id),
      (list) => [
        h(
          'ul',
          { className: 'troubles' },
          ...list.map(({ name, state, error }) =>
            h(
              'li',
              {},
              h('strong', {}, name),
              ` ${state === 'failed' ? 'gescheitert' : 'unterwegs'}`,
              error && h('small', {}, reason(error)),
            ),
          ),
        ),
        !!letter.failed &&
          session.mail &&
          button('again', 'Gescheiterte noch einmal senden', async (from) => {
            if (
              await attempt(
                from,
                () => api.retry(letter.id),
                'Der Server versucht es noch einmal.',
              )
            ) {
              it.open = false
              changed()
            }
          }),
      ],
    )
  }
  return it
}

const reason = (error: string) =>
  error === 'unwanted'
    ? 'Gesperrt, ohne Adresse oder ohne Wunsch nach Neuigkeiten.'
    : error
