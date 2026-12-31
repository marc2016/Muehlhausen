import { recall, remember } from '../storage'

/** What somebody wrote. The account stays the same whatever they are called. */
export interface Message {
  account: number
  name: string
  text: string
}

/** What the server says about the chat. */
export type ChatNews =
  | ({ type: 'said' } & Message)
  /** The server did not pass on what this player wrote. */
  | { type: 'unsaid'; reason: string; minutes: number }
  /** What this account wrote shall go. */
  | { type: 'hush'; account: number }

/** As long as the server takes it. */
export const LONGEST = 200
/** So many messages are kept, only as long as the game is open. */
const MOST = 100
const KEY = 'chat-hidden'

/** What was written since the game was opened, without those whom the player hides. */
export class Chat {
  /** What came while the chat was closed. */
  unread = 0
  /** What the player has typed but not sent. */
  draft = ''
  private kept: Message[] = []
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

  get messages(): Message[] {
    return this.kept.filter(({ account }) => !this.hidden.has(account))
  }

  /** Those whom the player hides. */
  get others(): { account: number; name: string }[] {
    return [...this.hidden].map(([account, name]) => ({ account, name }))
  }

  /** Takes a message and returns whether the player shall see it. */
  add({ account, name, text }: Message): boolean {
    this.kept = [...this.kept, { account, name, text }].slice(-MOST)
    return !this.hidden.has(account)
  }

  /** Forgets what an account wrote. */
  hush(account: number) {
    this.kept = this.kept.filter((message) => message.account !== account)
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
