import { type Account, signInAgain } from '../account/account'
import { forget, recall, remember } from '../storage'
import { type Game, newGame, readGame } from './game'
import { mergeDone, mergeFinds, mergeGames } from './merge'

/** Milliseconds between two messages to the server. */
const PAUSE = 15_000
const PATIENCE = 10_000
/** How often the game is put together with news before it waits for the next time. */
const TRIES = 3
/** So many visits are remembered in a game, and so many unanswered messages here. */
const VISITS = 20
const UNANSWERED = 5

/** The code of a game from before accounts as the server knows it, or null if it cannot be one. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '')
  return /^[2-9A-HJ-NP-Z]{16}$/.test(code) ? code : null
}

/** A message to the server whose answer never came: it may have arrived or not. */
interface Attempt {
  visit: string
  game: Game
}

/** What this browser knows about the copy on the server. */
interface Sync {
  /** Counted by the server; 0 if it has no game. */
  version: number
  /** The last copy that both had, or null if it is not known. */
  base: Game | null
  unanswered: Attempt[]
  /** The game here replaces the one on the server, whatever that is. */
  replaces?: true
}

interface Kept {
  game: Game
  sync: Sync
}

/** Reads a game that is kept in this browser. */
function kept(text: string | null): Kept | null {
  try {
    const { sync, ...rest } = JSON.parse(text ?? 'null') as Game & {
        sync?: Sync
      },
      game = readGame(rest)
    return (
      game && {
        game,
        // Games from before there were versions have none.
        sync: sync ?? { version: 0, base: null, unanswered: [] },
      }
    )
  } catch {
    // Damaged: the game begins anew.
    return null
  }
}

const copy = (game: Game) => structuredClone(game)

/** What the server has: `game` is null if there is none, or none that can be read. */
interface Stored {
  version: number
  game: Game | null
}

const versionOf = (response: Response) =>
  Number(response.headers.get('Save-Version') ?? -1)

const isRefused = ({ status }: Response) => status === 401 || status === 403

/** Another tab may have signed in with another account since: then the server refuses. */
const of = ({ id }: Account) => ({ 'Save-Account': `${id}` })

/** Asks the server for a game. Throws an error if it is away. */
async function fetchGame(account: Account, code?: string): Promise<Stored> {
  const response = await fetch('/api/save', {
    headers: code ? { 'Save-Code': code } : of(account),
    signal: AbortSignal.timeout(5000),
  })
  if (isRefused(response)) void signInAgain()
  if (response.status === 404) return { version: 0, game: null }
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return { version: versionOf(response), game: readGame(await response.json()) }
}

/**
 * Keeps the game in this browser and, for whoever is signed in, on the server. Each
 * account has a copy of its own here, and there is one more for playing without. The same
 * account may play elsewhere at the same time; then both copies are put together.
 */
export class Saves {
  game: Game
  private readonly account: Account | null
  private readonly key: string
  /** Hears that the game now holds progress from elsewhere. */
  private readonly news: () => void
  private readonly visit = `v${Math.random().toString(36).slice(2, 9)}`
  /** This account has not been played in this browser yet. */
  private isNew: boolean
  private sync: Sync
  /** What this page wrote last. Something else comes from another tab. */
  private written: string | null
  /** Where the player stood when the page was opened. */
  private readonly place: Game['place']
  private next = 0
  /** Only one thing at a time is done with the server. */
  private busy?: Promise<unknown>
  private ended = false

  constructor(account: Account | null, news: () => void = () => {}) {
    this.account = account
    this.news = news
    this.key = account ? `game.${account.id}` : 'game'
    this.written = recall(this.key)
    const here = kept(this.written)
    this.isNew = !!account && !here
    this.game = here?.game ?? newGame()
    this.sync = here?.sync ?? { version: 0, base: newGame(), unanswered: [] }
    this.place = this.game.place
  }

  /**
   * Gets the server's copy and adds what is new there. Returns whether there was
   * anything. At the start, the player also goes to where they were last.
   */
  async refresh(atStart = false): Promise<boolean> {
    const { account } = this
    if (!account || this.ended) return false
    return this.alone(async () => {
      try {
        const stored = await fetchGame(account)
        if (this.ended) return false
        return this.take(stored, atStart) || (!stored.game && this.adopt())
      } catch {
        return false
      }
    })
  }

  /** A new account takes over what was played here without one. */
  private adopt(): boolean {
    const here = this.isNew && kept(recall('game'))
    if (!here) return false
    this.isNew = false
    this.game = {
      ...here.game,
      ...this.gifts,
      revision: Math.max(this.game.revision, here.game.revision) + 1,
    }
    this.store()
    forget('game')
    forget('code')
    return true
  }

  /** They belong to the account and not to the game that replaces this one. */
  private get gifts(): Pick<Game, 'gifts'> {
    const { gifts } = this.game
    return gifts === undefined ? {} : { gifts }
  }

  /** Goes on with a game from before there were accounts. */
  async open(text: string): Promise<'ok' | 'unknown' | 'offline'> {
    const code = readCode(text),
      { account } = this
    if (!code || !account) return 'unknown'
    return this.alone(async () => {
      try {
        const { game } = await fetchGame(account, code)
        if (!game) return 'unknown'
        const revision = Math.max(this.game.revision, game.revision) + 1
        this.game = { ...game, ...this.gifts, revision }
        this.sync = {
          version: this.sync.version,
          base: null,
          unanswered: [],
          replaces: true,
        }
        this.store()
        return 'ok'
      } catch {
        return 'offline'
      }
    })
  }

  /** Keeps the game as it is now in this browser. */
  keep() {
    if (this.ended) return
    const other = recall(this.key)
    if (other !== this.written) this.fold(kept(other))
    this.game.revision++
    this.store()
  }

  /** Sends what is new to the server, at once or when it is time again. */
  async send(now: number, atOnce = false): Promise<void> {
    const { account } = this
    if (!account || this.ended) return
    if (!atOnce && (this.busy || this.isSent || now < this.next)) return
    this.next = now + PAUSE
    await this.alone(() => this.put(account))
  }

  /** Forgets the game in this browser, and keeps nothing any more. */
  end() {
    this.ended = true
    forget(this.key)
  }

  /** Does the server have everything? */
  get isSent() {
    return this.game.revision === (this.sync.base?.revision ?? 0)
  }

  /** Waits until nothing else is under way. Begins at once if that is so already. */
  private async alone<T>(work: () => Promise<T>): Promise<T> {
    while (this.busy) await this.busy
    const doing = work()
    this.busy = doing
    try {
      return await doing
    } finally {
      this.busy = undefined
    }
  }

  private async put(account: Account) {
    for (let tries = 0; tries < TRIES && !this.isSent && !this.ended; tries++) {
      const { sync } = this,
        others = Object.entries(this.game.devices ?? {}).filter(
          ([visit]) => visit !== this.visit,
        )
      this.game.devices = Object.fromEntries([
        ...others.slice(1 - VISITS),
        [this.visit, this.game.revision],
      ])
      const game = copy(this.game)
      sync.unanswered = [...sync.unanswered, { visit: this.visit, game }].slice(
        -UNANSWERED,
      )
      // Before it is sent: when the page is closed, nobody hears the answer.
      this.store()
      let stored: Stored
      try {
        const response = await fetch('/api/save', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Save-Version': `${sync.version}`,
            ...of(account),
          },
          body: JSON.stringify(game),
          // Still arrives when the page is being closed.
          keepalive: true,
          signal: AbortSignal.timeout(PATIENCE),
        })
        if (isRefused(response)) return void signInAgain()
        if (response.ok) {
          this.sync = {
            version: versionOf(response),
            base: game,
            unanswered: [],
          }
          this.store()
          return
        }
        if (response.status !== 409) return
        const text = await response.text()
        stored = {
          version: versionOf(response),
          game: text ? readGame(JSON.parse(text)) : null,
        }
      } catch {
        // Not reachable: the next try sends it.
        return
      }
      if (this.take(stored)) this.news()
    }
  }

  /** Adds what the server has to the game. Returns whether that was anything new. */
  private take({ version, game: theirs }: Stored, atStart = false): boolean {
    const { sync } = this
    if (version === sync.version || this.ended) return false
    const arrived = sync.unanswered.findLast(
        ({ visit, game }) => theirs?.devices?.[visit] === game.revision,
      ),
      // An older version means that the server went back to a backup.
      base = arrived?.game ?? (version < sync.version ? null : sync.base)
    if (sync.replaces && !arrived) {
      sync.version = version
      this.store()
      return false
    }
    this.sync = {
      version,
      base: theirs && copy(theirs),
      unanswered: arrived ? [] : sync.unanswered,
    }
    if (theirs) {
      // Reading puts the parts in order, so that they can be compared.
      const mine = readGame(this.game) ?? this.game,
        { place, device } = mine
      if (atStart) mine.place = this.place
      const game =
        base?.revision === mine.revision
          ? copy(theirs)
          : mergeGames({ mine, theirs, base })
      this.game = {
        ...game,
        // Nobody is moved while they play.
        ...(place && !(atStart && game.place) && { place }),
        ...(device !== undefined && !atStart && { device }),
      }
    }
    this.store()
    return !!theirs
  }

  /** Another tab wrote here. What it did not send yet would be lost with its copy. */
  private fold(other: Kept | null) {
    if (!other) return
    const { game } = this,
      { errands } = game,
      base = other.sync.base,
      finds = mergeFinds({
        mine: other.game.finds,
        theirs: game.finds,
        base: base && base.finds,
      }),
      done = mergeDone({
        mine: other.game.errands.done,
        theirs: errands.done,
        base: base && base.errands.done,
      }),
      isDone = done.some((n, i) => n > errands.done[i])
    if (finds.length === game.finds.length && !isDone) return
    const { active } = errands
    game.finds = finds
    game.errands = {
      done,
      active:
        active !== null && done[active] === errands.done[active]
          ? active
          : null,
    }
    this.news()
  }

  private store() {
    const text = JSON.stringify({ ...this.game, sync: this.sync })
    if (remember(this.key, text)) this.written = text
  }
}
