import {
  MOST_COINS,
  type Role,
  ROLES,
  session,
  type User,
  users,
} from '../account/account'
import {
  attempt,
  button,
  confirmed,
  count,
  date,
  dialog,
  field,
  h,
  moment,
  toast,
} from './dom'
import { openLetterTo } from './mails'
import type { Page } from './main'

const isAdmin = () => session.account!.role === 'admin'

const select = (label: string, options: Record<string, string>) => {
  const it = h('select', { 'aria-label': label })
  for (const [value, text] of Object.entries(options))
    it.add(new Option(text, value))
  return it
}

export const showPlayers: Page = (place) => {
  const search = h('input', {
      type: 'search',
      placeholder: isAdmin()
        ? 'Spitzname oder E-Mail suchen'
        : 'Spitzname suchen',
      'aria-label': 'Suchen',
      autocomplete: 'off',
      spellcheck: false,
    }),
    role = select('Rolle', { '': 'Alle Rollen', ...ROLES }),
    state = select('Zustand', {
      '': 'Alle',
      present: 'Gerade im Dorf',
      blocked: 'Gesperrt',
      muted: 'Stummgeschaltet',
      ...(isAdmin() && {
        address: 'E-Mail bestätigt',
        'no-address': 'E-Mail nicht bestätigt',
      }),
    }),
    order = select('Reihenfolge', {
      name: 'Nach Namen',
      new: 'Neueste zuerst',
      seen: 'Zuletzt da',
    }),
    total = h('p', { className: 'total', role: 'status' }),
    list = h('ul', { className: 'players' }),
    more = button(
      'down',
      'Mehr zeigen',
      () => load(list.childElementCount),
      'plain',
    )
  more.hidden = true
  place.append(
    h('div', { className: 'filters' }, search, role, state, order),
    total,
    list,
    more,
  )

  let request = 0
  const load = async (from = 0) => {
    const mine = ++request
    try {
      const found = await users.list({
        search: search.value,
        role: role.value,
        state: state.value,
        order: order.value,
        from: String(from),
      })
      // Meanwhile something else was searched.
      if (mine !== request) return
      if (!from) list.replaceChildren()
      list.append(...found.users.map(entry))
      more.hidden = list.childElementCount >= found.total
      total.textContent = found.total
        ? count(found.total, 'Konto', 'Konten')
        : 'Kein Konto passt dazu.'
    } catch (error) {
      if (mine === request) total.textContent = (error as Error).message
    }
  }
  const entry = (user: User) =>
    h(
      'li',
      {},
      h(
        'button',
        { type: 'button', onclick: () => openPlayer(user, () => load()) },
        h('strong', {}, user.name),
        tags(user),
        h('span', { className: 'mail' }, isAdmin() ? addressOf(user) : ''),
        h('span', { className: 'seen' }, `zuletzt ${date(user.seenAt)}`),
      ),
    )

  let typing: ReturnType<typeof setTimeout>
  search.oninput = () => {
    clearTimeout(typing)
    typing = setTimeout(load, 300)
  }
  role.onchange = state.onchange = order.onchange = () => load()
  void load()
  return () => {
    clearTimeout(typing)
    request++
  }
}

const addressOf = (user: User) =>
  user.address
    ? user.address + (user.confirmed ? '' : ' (nicht bestätigt)')
    : 'keine E-Mail'

const isMuted = (user: User) =>
  !!user.mutedUntil && Date.parse(user.mutedUntil) > Date.now()

const tags = (user: User) =>
  h(
    'span',
    { className: 'tags' },
    user.role !== 'player' && h('em', { className: 'role' }, ROLES[user.role]),
    user.present && h('em', { className: 'good' }, 'im Dorf'),
    user.blocked && h('em', { className: 'bad' }, 'gesperrt'),
    isMuted(user) && h('em', { className: 'bad' }, 'stumm'),
  )

function openPlayer(user: User, changed: () => void) {
  const self = session.account!,
    body = h('div', {}),
    it = dialog(user.name, 'drawer', body)
  let isChanged = false
  it.addEventListener('close', () => isChanged && changed())

  /** Changes the account and shows it anew. */
  const change = async (
    from: HTMLButtonElement | null,
    work: () => Promise<unknown>,
    done: string,
  ) => {
    const ok = await attempt(from, work, done)
    if (ok) isChanged = true
    show()
    return ok
  }

  const show = () => {
    const fact = (label: string, value: string) =>
      h('div', {}, h('dt', {}, label), h('dd', {}, value))
    body.replaceChildren(
      h(
        'header',
        {},
        h('div', {}, h('h2', {}, user.name), tags(user)),
        button('cross', 'Schließen', () => it.close(), 'plain'),
      ),
      h(
        'dl',
        {},
        fact('Dabei seit', date(user.createdAt)),
        fact('Zuletzt da', moment(user.seenAt)),
        fact('Spielstand', user.savedAt ? moment(user.savedAt) : 'keiner'),
        fact('Angemeldet', `auf ${count(user.devices, 'Gerät', 'Geräten')}`),
        ...(self.role === 'admin'
          ? [
              fact('E-Mail', addressOf(user)),
              fact('Neuigkeiten', user.news ? 'ja' : 'nein'),
              fact('Geschenkt', count(user.gifted, 'Taler', 'Taler')),
            ]
          : []),
      ),
      ...(user.id === self.id
        ? [
            h(
              'p',
              { className: 'empty' },
              'Das bist du. Dein eigenes Konto änderst du unter Einstellungen.',
            ),
            ...(self.role === 'admin' ? [gift()] : []),
          ]
        : actions()),
    )
  }

  const gift = () => {
    const coins = h('input', {
        type: 'number',
        inputMode: 'numeric',
        min: '1',
        max: String(MOST_COINS),
        step: '1',
        value: '50',
        required: true,
      }),
      give = h('button', { 'data-icon': 'coin' }, 'Schenken')
    return h(
      'section',
      {},
      h('h3', {}, 'Taler schenken'),
      h(
        'p',
        {},
        'Wer gerade im Dorf ist, bekommt sie sofort, sonst beim nächsten Besuch.',
      ),
      h(
        'form',
        {
          className: 'inline',
          onsubmit: (event: Event) => {
            event.preventDefault()
            const n = +coins.value
            void change(
              give,
              async () => {
                await users.give(user.id, n)
                user.gifted += n
              },
              `${user.name} bekommt ${count(n, 'Taler', 'Taler')}.`,
            )
          },
        },
        field('Wie viele', coins),
        give,
      ),
    )
  }

  const actions = () => {
    const mayBlock = self.role === 'admin' || user.role === 'player'
    const block =
      mayBlock &&
      h(
        'section',
        {},
        h('h3', {}, user.blocked ? 'Gesperrt' : 'Sperren'),
        h(
          'p',
          {},
          user.blocked
            ? 'Das Konto kann sich nicht anmelden.'
            : 'Wirft den Spieler sofort aus dem Dorf. Anmelden geht dann nicht mehr. Der Spielstand bleibt.',
        ),
        button(
          user.blocked ? 'check' : 'lock',
          user.blocked ? 'Entsperren' : 'Sperren',
          (from) =>
            change(
              from,
              async () => {
                await users.block(user.id, !user.blocked)
                user.blocked = !user.blocked
                if (user.blocked) {
                  user.present = false
                  user.devices = 0
                }
              },
              user.blocked
                ? `${user.name} kann sich wieder anmelden.`
                : `${user.name} ist gesperrt.`,
            ),
          user.blocked ? '' : 'danger',
        ),
      )
    const mute = (label: string, minutes: number) =>
      button(
        minutes ? 'mute' : 'chat',
        label,
        (from) =>
          change(
            from,
            async () => {
              await users.mute(user.id, minutes)
              user.mutedUntil = minutes
                ? new Date(Date.now() + minutes * 60_000).toISOString()
                : null
            },
            minutes
              ? `${user.name} kann im Chat nicht mehr schreiben.`
              : `${user.name} kann im Chat wieder schreiben.`,
          ),
        minutes ? 'plain' : '',
      )
    const chat =
      mayBlock &&
      h(
        'section',
        {},
        h('h3', {}, isMuted(user) ? 'Stummgeschaltet' : 'Stummschalten'),
        h(
          'p',
          {},
          isMuted(user)
            ? `Kann im Chat bis ${moment(user.mutedUntil!)} nur lesen.`
            : 'Der Spieler kann weiterspielen und im Chat lesen, aber nicht schreiben. Seine Nachrichten verschwinden bei allen.',
        ),
        h(
          'div',
          { className: 'row' },
          ...(isMuted(user)
            ? [mute('Wieder schreiben lassen', 0)]
            : [
                mute('1 Stunde', 60),
                mute('1 Tag', 1440),
                mute('30 Tage', 43_200),
              ]),
        ),
      )
    if (self.role !== 'admin') return chat && block ? [chat, block] : []

    const role = select(`Rolle von ${user.name}`, ROLES),
      name = h('input', { value: user.name, maxLength: 20, required: true })
    role.value = user.role
    role.onchange = () =>
      change(
        null,
        async () => {
          await users.setRole(user.id, role.value as Role)
          user.role = role.value as Role
        },
        `${user.name} ist jetzt ${ROLES[role.value as Role]}.`,
      )
    const rename = h(
      'button',
      { className: 'plain', 'data-icon': 'pencil' },
      'Umbenennen',
    )
    const secret = h('p', { className: 'secret', role: 'status' })
    secret.hidden = true
    return [
      h(
        'section',
        {},
        h('h3', {}, 'Rolle und Spitzname'),
        field(
          'Rolle',
          role,
          'Moderatoren sperren Spieler und schalten sie stumm. Admins dürfen alles.',
        ),
        h(
          'form',
          {
            className: 'inline',
            onsubmit: (event: Event) => {
              event.preventDefault()
              const next = name.value.trim()
              void change(
                rename,
                async () => {
                  await users.rename(user.id, next)
                  user.name = next
                },
                `Das Konto heißt jetzt ${next}. Sag dem Spieler Bescheid, falls er sich damit anmeldet.`,
              )
            },
          },
          field('Spitzname', name),
          rename,
        ),
      ),
      gift(),
      h(
        'section',
        {},
        h('h3', {}, 'E-Mail und Passwort'),
        !user.confirmed &&
          h(
            'p',
            {},
            'Ohne bestätigte E-Mail-Adresse geht nur ein neues Passwort, das du selbst weitergibst.',
          ),
        h(
          'div',
          { className: 'row' },
          user.confirmed &&
            session.mail &&
            button('mail', 'E-Mail schreiben', () => {
              it.close()
              openLetterTo(user)
            }),
          user.confirmed &&
            session.mail &&
            button(
              'send',
              'Passwort-Link schicken',
              (from) =>
                attempt(
                  from,
                  () => users.sendLink(user.id),
                  `Der Link ist unterwegs an ${user.address}.`,
                ),
              'plain',
            ),
          button(
            'eye',
            'Neues Passwort anzeigen',
            async (from) => {
              if (
                await confirmed(
                  'Neues Passwort setzen?',
                  `Das alte Passwort von ${user.name} gilt dann nicht mehr, und alle Geräte werden abgemeldet.`,
                  'Neues Passwort setzen',
                  'key',
                )
              )
                await attempt(from, async () => {
                  const password = await users.newPassword(user.id)
                  secret.replaceChildren(
                    h('strong', {}, password),
                    ' Gib es weiter. Es wird nur dieses eine Mal gezeigt.',
                  )
                  secret.hidden = false
                  isChanged = true
                })
            },
            'plain',
          ),
          user.devices > 0 &&
            button(
              'logout',
              'Überall abmelden',
              (from) =>
                change(
                  from,
                  async () => {
                    await users.signOut(user.id)
                    user.devices = 0
                    user.present = false
                  },
                  `${user.name} ist überall abgemeldet.`,
                ),
              'plain',
            ),
        ),
        secret,
      ),
      chat,
      block,
      h(
        'section',
        {},
        h('h3', {}, 'Löschen'),
        h('p', {}, 'Konto und Spielstand sind danach endgültig weg.'),
        button(
          'trash',
          'Konto löschen',
          async (from) => {
            if (
              !(await confirmed(
                `${user.name} löschen?`,
                'Konto, Spielstand und E-Mail-Adresse werden gelöscht. Das lässt sich nicht rückgängig machen.',
                'Endgültig löschen',
              ))
            )
              return
            if (await attempt(from, () => users.remove(user.id))) {
              isChanged = true
              it.close()
              toast(`${user.name} ist gelöscht.`)
            }
          },
          'danger',
        ),
      ),
    ].filter((part) => !!part)
  }
  show()
}
