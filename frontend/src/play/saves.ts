import type { Account } from '../account/account'
import { forget, recall, remember } from '../storage'
import { type Game, newGame, readGame } from './game'

/** Milliseconds between two messages to the server. */
const PAUSE = 15_000

/** The code of a game from before accounts as the server knows it, or null if it cannot be one. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '')
  return /^[2-9A-HJ-NP-Z]{16}$/.test(code) ? code : null
}

/** Reads a game that is kept in this browser. */
function kept(key: string): Game | null {
  try {
    return readGame(JSON.parse(recall(key) ?? 'null'))
  } catch {
    // Damaged: the game begins anew.
    return null
  }
}

/** Asks the server for a game: null if it has none, an error if it is away. */
async function fetchGame(code?: string): Promise<Game | null> {
  const response = await fetch('/api/save', {
    headers: code ? { 'Save-Code': code } : {},
    signal: AbortSignal.timeout(5000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return readGame(await response.json())
}

/**
 * Keeps the game in this browser and, for whoever is signed in, on the server. Each
 * account has a copy of its own here, and there is one more for playing without.
 */
export class Saves {
  game: Game
  private readonly account: Account | null
  private readonly key: string
  /** This account has not been played in this browser yet. */
  private isNew: boolean
  /** The revision that the server has. */
  private sent = 0
  private next = 0
  private sending?: Promise<void>
  private ended = false

  constructor(account: Account | null) {
    this.account = account
    this.key = account ? `game.${account.id}` : 'game'
    const game = kept(this.key)
    this.isNew = !!account && !game
    this.game = game ?? newGame()
  }

  /** Gets the server's copy. Returns whether another game is now in use. */
  async refresh(): Promise<boolean> {
    if (!this.account) return false
    try {
      const game = await fetchGame()
      if (this.ended) return false
      if (!game) return this.adopt()
      if (game.revision <= this.game.revision) {
        this.sent = Math.max(this.sent, game.revision)
        return false
      }
      this.use(game)
      this.sent = game.revision
      return true
    } catch {
      return false
    }
  }

  /** A new account takes over what was played here without one. */
  private adopt(): boolean {
    const game = this.isNew && kept('game')
    if (!game) return false
    this.isNew = false
    this.replace(game)
    forget('game')
    forget('code')
    return true
  }

  /** Goes on with a game from before there were accounts. */
  async open(text: string): Promise<'ok' | 'unknown' | 'offline'> {
    const code = readCode(text)
    if (!code) return 'unknown'
    try {
      const game = await fetchGame(code)
      if (!game) return 'unknown'
      this.replace(game)
      return 'ok'
    } catch {
      return 'offline'
    }
  }

  /** Keeps the game as it is now in this browser. */
  keep() {
    if (this.ended) return
    this.game.revision++
    remember(this.key, JSON.stringify(this.game))
  }

  /** Sends what is new to the server, at once or when it is time again. */
  async send(now: number, atOnce = false): Promise<void> {
    if (!this.account || this.ended) return
    if (this.sending) {
      if (!atOnce) return
      await this.sending
    }
    if (this.game.revision === this.sent || (!atOnce && now < this.next)) return
    this.next = now + PAUSE
    this.sending = this.put()
    await this.sending
    this.sending = undefined
  }

  /** Forgets the game in this browser, and keeps nothing any more. */
  end() {
    this.ended = true
    forget(this.key)
  }

  /** Does the server have everything? */
  get isSent() {
    return this.game.revision === this.sent
  }

  private async put() {
    const { revision } = this.game
    try {
      const response = await fetch('/api/save', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.game),
        // Still arrives when the page is being closed.
        keepalive: true,
      })
      if (response.ok) this.sent = revision
    } catch {
      // Not reachable: the next try sends it.
    }
  }

  /** Uses a game that shall win over all copies of this account. */
  private replace(game: Game) {
    this.use({
      ...game,
      revision: Math.max(this.game.revision, this.sent, game.revision) + 1,
    })
  }

  private use(game: Game) {
    this.game = game
    remember(this.key, JSON.stringify(game))
  }
}
