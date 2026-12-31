import { recall, remember } from '../storage'

/** What somebody wrote. The account stays the same whatever they are called. */
export interface Message {
  account: number
  name: string
  text: string
}

/** Who reads a message: everybody in the village, or only the player's friends. */
export type Circle = 'all' | 'friends'

/** What the server says about the chat. */
export type ChatNews =
  | ({ type: 'said' } & Message)
  /** Only friends get this. */
  | ({ type: 'told' } & Message)
  /** The server did not pass on what this player wrote. */
  | { type: 'unsaid'; reason: string; minutes: number }
  /** What this account wrote shall go. */
  | { type: 'hush'; account: number }

/** As long as the server takes it. */
export const LONGEST = 200
/** So many messages of each circle are kept, only as long as the game is open. */
const MOST = 100
const KEY = 'chat-hidden'

/** What was written since the game was opened, without those whom the player hides. */
export class Chat {
  /** What came while the player did not see it. */
  readonly unread = { all: 0, friends: 0 }
  /** What the player has typed but not sent. */
  readonly draft = { all: '', friends: '' }
  private readonly kept: Record<Circle, Message[]> = { all: [], friends: [] }
  /** Accounts and what they were called. */
  private readonly hidden = new Map<number, string>()

  constructor() {
    try {
      for (const [id, name] of JSON.parse(recall(KEY) ?? '[]'))
        if (typeof id === 'number') this.hidden.set(id, String(name))
    } catch {
      // Nobody is hidden then.
    }
  }

  messages(circle: Circle): Message[] {
    return this.kept[circle].filter(({ account }) => !this.hidden.has(account))
  }

  /** Those whom the player hides. */
  get others(): { account: number; name: string }[] {
    return [...this.hidden].map(([account, name]) => ({ account, name }))
  }

  /** Takes a message and returns whether the player shall see it. */
  add(circle: Circle, { account, name, text }: Message): boolean {
    this.kept[circle] = [...this.kept[circle], { account, name, text }].slice(
      -MOST,
    )
    return !this.hidden.has(account)
  }

  /** Forgets what an account wrote. */
  hush(account: number) {
    for (const circle of ['all', 'friends'] as const)
      this.kept[circle] = this.kept[circle].filter(
        (message) => message.account !== account,
      )
  }

  hide(account: number, name: string) {
    this.hidden.set(account, name)
    this.keep()
  }

  show(account: number) {
    this.hidden.delete(account)
    this.keep()
  }

  private keep() {
    remember(KEY, JSON.stringify([...this.hidden]))
  }
}

/** Several names in one sentence: "Ben, Cem und 3 weitere". */
export function list(names: string[]): string {
  const rest = names.length - 3
  if (rest > 1) return `${names.slice(0, 3).join(', ')} und ${rest} weitere`
  return names.join(', ').replace(/, ([^,]*)$/, ' und $1')
}

/** Who reads what the player writes to friends, and who has not added the player yet. */
export function readers(here: string[], waiting: string[]): string {
  const read = here.length
    ? `Es ${here.length > 1 ? 'lesen' : 'liest'} mit: ${list(here)}.`
    : 'Gerade ist keiner deiner Freunde im Dorf.'
  if (!waiting.length) return read
  return `${read} ${list(waiting)} ${waiting.length > 1 ? 'müssen' : 'muss'} dich erst zu den Kontakten nehmen.`
}

/** For how long, in words: "noch 5 Minuten". */
export function left(minutes: number): string {
  const [count, one, many] =
    minutes < 60
      ? [minutes, 'Minute', 'Minuten']
      : minutes < 48 * 60
        ? [Math.ceil(minutes / 60), 'Stunde', 'Stunden']
        : [Math.ceil(minutes / 1440), 'Tag', 'Tage']
  return `noch ${count} ${count === 1 ? one : many}`
}
