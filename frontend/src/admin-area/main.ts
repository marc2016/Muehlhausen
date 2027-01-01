import '@fontsource/press-start-2p'
import '../icons.css'
import './admin.css'

import {
  becomeAdmin,
  type Role,
  ROLES,
  session,
  signIn,
  signOut,
  whoPlays,
} from '../account/account'
import { canUsePasskeys, signInWithPasskey } from '../account/passkey'
import { attempt, button, field, h } from './dom'
import { showLog } from './log'
import { showMails } from './mails'
import { showNotes } from './notes'
import { showOverview } from './overview'
import { showPlayers } from './players'
import { showSettings } from './settings'
import { showStatistics } from './statistics'
import { showVillage } from './village'

/** Fills the page. What it returns is called when the page is left. */
export type Page = (place: HTMLElement) => void | (() => void)

const PAGES: Record<
  string,
  { title: string; icon: string; role: Role; show: Page }
> = {
  start: {
    title: 'Start',
    icon: 'clock',
    role: 'moderator',
    show: showOverview,
  },
  statistik: {
    title: 'Statistik',
    icon: 'chart',
    role: 'admin',
    show: showStatistics,
  },
  spieler: {
    title: 'Spieler',
    icon: 'person',
    role: 'moderator',
    show: showPlayers,
  },
  mails: { title: 'E-Mails', icon: 'mail', role: 'admin', show: showMails },
  dorf: { title: 'Dorf', icon: 'tent', role: 'admin', show: showVillage },
  notizen: { title: 'Notizen', icon: 'note', role: 'admin', show: showNotes },
  einstellungen: {
    title: 'Einstellungen',
    icon: 'gear',
    role: 'admin',
    show: showSettings,
  },
  protokoll: { title: 'Protokoll', icon: 'menu', role: 'admin', show: showLog },
}

const app = document.querySelector<HTMLElement>('#app')!
const logo = () =>
  h('img', {
    src: '/title/logo.png',
    alt: 'Unna-Mühlhausen',
    width: 278,
    height: 124,
  })

/** A single box in the middle, for whoever is not in yet. */
function door(title: string, ...content: (HTMLElement | false)[]) {
  app.replaceChildren(
    h(
      'main',
      { className: 'door' },
      logo(),
      h('section', { className: 'card' }, h('h1', {}, title), ...content),
    ),
  )
  app.querySelector<HTMLElement>('input')?.focus()
}

const leave = () =>
  button(
    'logout',
    'Abmelden',
    (it) =>
      attempt(it, async () => {
        await signOut()
        await start()
      }),
    'plain',
  )

function showSignIn() {
  const name = h('input', {
      autocomplete: 'username',
      autocapitalize: 'none',
      spellcheck: false,
      maxLength: 254,
      required: true,
    }),
    password = h('input', {
      type: 'password',
      autocomplete: 'current-password',
      required: true,
    }),
    send = h('button', { 'data-icon': 'login' }, 'Anmelden')
  door(
    'Admin-Bereich',
    h(
      'form',
      {
        onsubmit: (event: Event) => {
          event.preventDefault()
          void attempt(send, async () => {
            await signIn(name.value, password.value)
            await start()
          })
        },
      },
      field('E-Mail oder Spitzname', name),
      field('Passwort', password),
      send,
    ),
    canUsePasskeys() &&
      button(
        'key',
        'Mit Passkey anmelden',
        (it) =>
          attempt(it, async () => {
            await signInWithPasskey()
            await start()
          }),
        'plain door-passkey',
      ),
    h(
      'p',
      { className: 'links' },
      session.mail && h('a', { href: '/konto/' }, 'Passwort vergessen?'),
      h('a', { href: '/' }, 'Zum Spiel'),
    ),
  )
}

/** Players see nothing here, but whoever runs the server becomes the first admin. */
function showCode() {
  const code = h('input', {
      type: 'password',
      autocomplete: 'off',
      required: true,
    }),
    send = h('button', { 'data-icon': 'shield' }, 'Admin werden')
  door(
    'Nur für Admins',
    h(
      'p',
      {},
      `Du bist als ${session.account!.name} angemeldet. Dieses Konto darf hier nichts ändern.`,
    ),
    h(
      'form',
      {
        onsubmit: (event: Event) => {
          event.preventDefault()
          void attempt(send, async () => {
            await becomeAdmin(code.value.trim())
            await start()
          })
        },
      },
      field(
        'Admin-Code',
        code,
        'Er steht als MUEHLHAUSEN_ADMIN_CODE in der Datei .env auf dem Server.',
      ),
      send,
    ),
    h('p', { className: 'links' }, leave(), h('a', { href: '/' }, 'Zum Spiel')),
  )
}

let left: (() => void) | void

function showFrame() {
  const { name, role } = session.account!,
    allowed = Object.entries(PAGES).filter(
      ([, page]) => role === 'admin' || page.role === role,
    ),
    title = h('h1', { tabIndex: -1 }),
    content = h('div', { className: 'content' }),
    links = allowed.map(([id, page]) =>
      h('a', { href: `#${id}`, 'data-icon': page.icon }, page.title),
    ),
    menu = h(
      'button',
      {
        type: 'button',
        className: 'menu',
        'aria-expanded': 'false',
        'data-icon': 'menu',
      },
      'Menü',
    ),
    side = h(
      'header',
      { className: 'side' },
      h('a', { href: '#start', className: 'home' }, logo()),
      menu,
      h('nav', { 'aria-label': 'Admin-Bereich' }, ...links),
      h(
        'div',
        { className: 'me' },
        h('p', {}, h('strong', {}, name), ROLES[role]),
        h('a', { href: '/' }, 'Zum Spiel'),
        leave(),
      ),
    )
  const fold = (open: boolean) => {
    side.classList.toggle('open', open)
    menu.setAttribute('aria-expanded', String(open))
  }
  menu.onclick = () => fold(!side.classList.contains('open'))

  const go = (first = false) => {
    const wanted = location.hash.slice(1).split('?')[0],
      [id, page] = allowed.find(([key]) => key === wanted) ?? allowed[0]
    left?.()
    fold(false)
    for (const link of links)
      if (link.hash === `#${id}`) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    title.textContent = page.title
    document.title = `${page.title} · Mühlhausen`
    content.replaceChildren()
    left = page.show(content)
    scrollTo(0, 0)
    // Tells screen readers that there is another page.
    if (!first) title.focus({ preventScroll: true })
  }
  app.replaceChildren(side, h('main', {}, title, content))
  onhashchange = () => go()
  go(true)
}

async function start() {
  left?.()
  left = undefined
  onhashchange = null
  const state = await whoPlays()
  if (state === 'offline')
    door(
      'Server nicht erreichbar',
      h('p', {}, 'Der Admin-Bereich braucht den Server des Spiels.'),
      button('again', 'Noch einmal versuchen', () => start()),
    )
  else if (!session.account) showSignIn()
  else if (session.account.role === 'player') showCode()
  else showFrame()
}
void start()
