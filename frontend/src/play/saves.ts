import { type Game, newGame, readGame } from './game'

const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
/** Milliseconds between two messages to the server. */
const PAUSE = 15_000

/** The code as the server knows it, or null if it cannot be one. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '')
  return /^[2-9A-HJ-NP-Z]{16}$/.test(code) ? code : null
}

export const showCode = (code: string) => code.match(/.{4}/g)!.join('-')

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return [...bytes].map((byte) => LETTERS[byte % 32]).join('')
}

/** The browser's storage can be switched off; the game then goes on without. */
function remember(key: string, value: string) {
  try {
    localStorage.setItem(`muehlhausen.${key}`, value)
  } catch {
    // Nothing is kept in this browser.
  }
}

function recall(key: string): string | null {
  try {
    return localStorage.getItem(`muehlhausen.${key}`)
  } catch {
    return null
  }
}

/** Asks the server for a game: null if it has none, an error if it is away. */
async function fetchGame(code: string): Promise<Game | null> {
  const response = await fetch('/api/save', {
    headers: { 'Save-Code': code },
    signal: AbortSignal.timeout(5000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return readGame(await response.json())
}

/** Keeps the game in this browser and on the server. */
export class Saves {
  game: Game
  code: string
  /** The revision that the server has. */
  private sent = 0
  private next = 0
  private sending = false

  constructor() {
    let game: Game | null = null
    try {
      game = readGame(JSON.parse(recall('game') ?? 'null'))
    } catch {
      // Damaged: the game begins anew.
    }
    this.game = game ?? newGame()
    this.code = readCode(recall('code') ?? '') ?? newCode()
    remember('code', this.code)
  }

  /** Gets the server's copy. Returns whether it is newer and now in use. */
  async refresh(): Promise<boolean> {
    try {
      const { code } = this,
        game = await fetchGame(code)
      if (code !== this.code || !game) return false
      if (game.revision <= this.game.revision) {
        this.sent = Math.max(this.sent, game.revision)
        return false
      }
      this.use(game)
      return true
    } catch {
      return false
    }
  }

  /** Changes to the game with this code. */
  async open(text: string): Promise<'ok' | 'unknown' | 'offline'> {
    const code = readCode(text)
    if (!code) return 'unknown'
    try {
      const game = await fetchGame(code)
      if (!game) return 'unknown'
      this.code = code
      remember('code', code)
      this.use(game)
      return 'ok'
    } catch {
      return 'offline'
    }
  }

  /** Keeps the game as it is now in this browser. */
  keep() {
    this.game.revision++
    remember('game', JSON.stringify(this.game))
  }

  /** Sends what is new to the server, at once or when it is time again. */
  async send(now: number, atOnce = false) {
    const { code } = this,
      { revision } = this.game
    if (revision === this.sent || this.sending || (!atOnce && now < this.next))
      return
    this.next = now + PAUSE
    this.sending = true
    try {
      const response = await fetch('/api/save', {
        method: 'PUT',
        headers: { 'Save-Code': code, 'Content-Type': 'application/json' },
        body: JSON.stringify(this.game),
        // Still arrives when the page is being closed.
        keepalive: true,
      })
      if (response.ok && code === this.code) this.sent = revision
    } catch {
      // Not reachable: the next try sends it.
    } finally {
      this.sending = false
    }
  }

  private use(game: Game) {
    this.game = game
    this.sent = game.revision
    remember('game', JSON.stringify(game))
  }
}
