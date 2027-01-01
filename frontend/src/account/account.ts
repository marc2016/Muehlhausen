import { forget, recall, remember } from '../storage'

export type Role = 'player' | 'moderator' | 'admin'

export interface Account {
  id: number
  /** The nickname. */
  name: string
  role: Role
  /** Accounts from before may lack one. */
  hasAddress: boolean
}

/** Somebody else's account, as moderators and admins see it. */
export interface User extends Account {
  blocked: boolean
  /** May not write in the chat until then; it may be over. */
  mutedUntil: string | null
  createdAt: string
  seenAt: string
  /** Only admins see it. */
  address: string | null
  confirmed: boolean
  news: boolean
  /** Is the player in the village right now? */
  present: boolean
  devices: number
  savedAt: string | null
  /** How many Taler admins ever gave the player. Only admins see it. */
  gifted: number
}

/** What the server knows about reaching the player by mail. */
export interface Contact {
  address: string | null
  /** Did the player open the link in the mail? */
  confirmed: boolean
  /** Shall replace the address as soon as its link is opened. */
  pending: string | null
  news: boolean
}

export const ROLES: Record<Role, string> = {
  player: 'Spieler',
  moderator: 'Moderator',
  admin: 'Admin',
}

/** Who plays, whether the server takes new players, and whether it can send mails. */
export const session: {
  account: Account | null
  registration: boolean
  mail: boolean
} = {
  account: null,
  registration: false,
  mail: false,
}

const PATIENCE = 10_000
/** So many Taler can be given at once. */
export const MOST_COINS = 10_000

const REASONS: Record<string, string> = {
  name: 'Der Spitzname braucht 3 bis 20 Zeichen: Buchstaben und Ziffern, dazwischen einzelne Leerzeichen, Punkte oder Striche.',
  password:
    'Das Passwort braucht mindestens 8 Zeichen und darf nicht zu lang sein.',
  taken: 'Diesen Spitznamen gibt es schon.',
  closed: 'Neue Konten sind gerade nicht möglich.',
  full: 'Es gibt keinen Platz mehr für neue Konten.',
  blocked: 'Dieses Konto ist gesperrt.',
  'signed-out': 'Du bist nicht mehr angemeldet. Lade die Seite neu.',
  'too-often': 'Zu viele Versuche. Bitte warte eine Viertelstunde.',
  role: 'Das darfst du nicht.',
  passkey: 'Der Passkey ließ sich nicht hinzufügen.',
  passkeys:
    'Mehr als 10 Passkeys gehen nicht. Entferne zuerst einen, den du nicht mehr brauchst.',
  'passkey-time': 'Das hat zu lange gedauert. Versuche es noch einmal.',
  'passkey-unknown':
    'Diesen Passkey kennt Mühlhausen nicht. Melde dich mit deinem Passwort an.',
  time: 'Diese Zeit geht nicht. Möglich sind die Jahre 2000 bis 2099.',
  unknown: 'Dieses Konto gibt es nicht mehr.',
  'not-here': 'Diese Person ist nicht mehr im Dorf.',
  friends: 'Mehr als 100 Kontakte gehen nicht.',
  address: 'Das ist keine gültige E-Mail-Adresse.',
  'address-taken': 'Diese Adresse gehört schon zu einem anderen Konto.',
  'no-address': 'Zu diesem Konto gibt es keine bestätigte E-Mail-Adresse.',
  'no-mail': 'Der Server kann gerade keine E-Mails verschicken.',
  'mail-url':
    'Die Adresse des Spiels muss mit https:// oder http:// beginnen und darf weder ? noch # enthalten.',
  'mail-host':
    'Das ist kein Mailserver. Er heißt zum Beispiel smtp.example.com.',
  'mail-port': 'Der Port ist eine Zahl von 1 bis 65535.',
  'mail-user': 'Der Benutzer ist zu lang oder enthält ungültige Zeichen.',
  'mail-password': 'Das Passwort ist zu lang oder enthält ungültige Zeichen.',
  'mail-password-again': 'Gib bitte auch das Passwort des Postfachs ein.',
  'mail-from':
    'Der Absender muss eine E-Mail-Adresse sein. Ohne Absender muss der Benutzer eine sein.',
  link: 'Dieser Link gilt nicht mehr. Er wurde schon benutzt oder ist zu alt.',
  coins: `Möglich sind 1 bis ${MOST_COINS.toLocaleString('de-DE')} ganze Taler auf einmal.`,
  letter: 'Betreff oder Text fehlt oder ist zu lang.',
  push: 'Mit diesem Browser gehen Mitteilungen leider nicht.',
  nobody: 'Es gibt niemanden, der diese E-Mail bekommen würde.',
}

/** The server refused, or did not answer. The message is for the player. */
export class Refused extends Error {}

/** Asks the server for something and returns its answer. */
export async function ask<T>(
  method: string,
  path: string,
  body?: object,
  wrong = 'Die Anmeldung stimmt nicht. Prüfe Spitzname oder E-Mail und das Passwort.',
  patience = PATIENCE,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(patience),
    })
    if (response.status === 204) return undefined as T
    if (response.ok) return (await response.json()) as T
  } catch {
    throw new Refused('Der Server antwortet nicht.')
  }
  const { error } = (await response.json().catch(() => ({}))) as {
    error?: string
  }
  throw new Refused(
    error === 'wrong'
      ? wrong
      : (REASONS[error ?? ''] ?? 'Das hat nicht geklappt.'),
  )
}

export function enter(account: Account) {
  session.account = account
  try {
    sessionStorage.removeItem(REMINDER)
  } catch {
    // Then there was no reminder either.
  }
  remember('account', JSON.stringify(account))
}

function lastAccount(): Account | null {
  try {
    const account = JSON.parse(recall('account') ?? 'null') as Account | null
    return Number.isInteger(account?.id) ? account : null
  } catch {
    return null
  }
}

/**
 * Finds out who plays. Without a server, as in the preview, everybody gets in; whoever
 * was signed in here before then goes on with their own game.
 */
export async function whoPlays(): Promise<'in' | 'out' | 'offline'> {
  // Before there were accounts, the browser kept this secret.
  forget('admin-code', 'muehlhausen-')
  try {
    const response = await fetch('/api/account', {
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error(`Status ${response.status}`)
    const state = (await response.json()) as typeof session
    if (typeof state.registration !== 'boolean') throw new Error('No server')
    session.registration = state.registration
    session.mail = state.mail === true
    if (state.account) {
      enter(state.account)
      return 'in'
    }
    session.account = null
    return 'out'
  } catch {
    session.account = lastAccount()
    return 'offline'
  }
}

const REMINDER = 'muehlhausen.signed-out'

/** The page is loaded anew next, and shall say then why the player has to sign in. */
export function remindToSignIn() {
  try {
    sessionStorage.setItem(REMINDER, 'yes')
  } catch {
    // The title appears without the reason.
  }
}

/** Was the player sent back to sign in again? */
export function isReminded(): boolean {
  try {
    return sessionStorage.getItem(REMINDER) !== null
  } catch {
    return false
  }
}

/** Does the server still know who plays here? Also true if it does not answer. */
export async function isSignedIn(): Promise<boolean> {
  try {
    const response = await fetch('/api/account', {
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return true
    const state = (await response.json()) as typeof session
    return (
      typeof state.registration !== 'boolean' ||
      state.account?.id === session.account?.id
    )
  } catch {
    return true
  }
}

/**
 * The server refused something that the player may do. If they are no longer signed in,
 * this leads back to the title. The game in this browser stays.
 */
export async function signInAgain() {
  if (await isSignedIn()) return
  remindToSignIn()
  location.reload()
}

export async function register(
  name: string,
  password: string,
  address: string,
  news: boolean,
) {
  enter(
    await ask<Account>('POST', 'account', { name, password, address, news }),
  )
}

export async function signIn(name: string, password: string) {
  enter(await ask<Account>('POST', 'session', { name, password }))
}

export async function signOut() {
  await ask('DELETE', 'session')
  leave()
}

export async function becomeAdmin(code: string) {
  enter(
    await ask<Account>(
      'POST',
      'account/admin',
      { code },
      'Der Code stimmt nicht.',
    ),
  )
}

export const WRONG_PASSWORD = 'Dein jetziges Passwort stimmt nicht.'

/** The player's own mail address. */
export const contact = {
  get: () => ask<Contact>('GET', 'account/address'),
  /** The password is needed only to replace an address. */
  change: (address: string, password = '') =>
    ask<Contact>(
      'PUT',
      'account/address',
      { password, address },
      WRONG_PASSWORD,
    ),
  setNews: (news: boolean) => ask<Contact>('PUT', 'account/news', { news }),
}

export async function changePassword(password: string, newPassword: string) {
  enter(
    await ask<Account>(
      'PUT',
      'account/password',
      { password, newPassword },
      WRONG_PASSWORD,
    ),
  )
}

export async function deleteAccount(password: string) {
  await ask('POST', 'account/delete', { password }, WRONG_PASSWORD)
  leave()
}

function leave() {
  session.account = null
  forget('account')
}

/** Gives an address to an account from before. */
export async function addAddress(address: string, news: boolean) {
  await contact.change(address)
  if (news) await contact.setNews(true)
  enter({ ...session.account!, hasAddress: true })
}

/** What moderators and admins do with the accounts of others. */
export const users = {
  list: (wanted: Record<string, string>) =>
    ask<{ total: number; users: User[] }>(
      'GET',
      `users?${new URLSearchParams(wanted)}`,
    ),
  rename: (id: number, name: string) =>
    ask<void>('PUT', `users/${id}/name`, { name }),
  signOut: (id: number) => ask<void>('DELETE', `users/${id}/sessions`),
  sendLink: (id: number) => ask<void>('POST', `users/${id}/password-link`),
  block: (id: number, blocked: boolean) =>
    ask<void>('PUT', `users/${id}/blocked`, { blocked }),
  /** Keeps somebody from writing in the chat; 0 minutes end it. */
  mute: (id: number, minutes: number) =>
    ask<void>('PUT', `users/${id}/muted`, { minutes }),
  give: (id: number, coins: number) =>
    ask<void>('POST', `users/${id}/gifts`, { coins }),
  setRole: (id: number, role: Role) =>
    ask<void>('PUT', `users/${id}/role`, { role }),
  newPassword: async (id: number) =>
    (await ask<{ password: string }>('PUT', `users/${id}/password`)).password,
  remove: (id: number) => ask<void>('DELETE', `users/${id}`),
  openRegistration: async (open: boolean) => {
    await ask<void>('PUT', 'registration', { open })
    session.registration = open
  },
}
