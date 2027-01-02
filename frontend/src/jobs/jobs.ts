import type { Paint } from '../gear/effects'
import type { Lamp } from '../map/darkness'
import type { Item } from '../map/map'
import type { Spot } from '../play/spots'
import type { KindName } from '../vehicles/kinds'

/** What the player can do on foot for a job, for its button. */
export interface Deed {
  label: string
  run(): void
}

/** Something to do for whoever drives a certain vehicle. */
export interface Job {
  /** Never used for another job. */
  id: string
  /** A few words, such as "Katze im Baum". */
  title: string
  /** What to do, in a short sentence; it may change on the way. */
  text: string
  /** Where the player is led, in units; it may change on the way. */
  at: Spot
  /** Asked for every frame: `gone` if it solved itself without the player. */
  state(): 'open' | 'done' | 'gone'
  /** From so far away it can be done; otherwise right at the place. */
  reach?: number
  /** It is done from the vehicle, so nobody is told to walk the rest. */
  seated?: boolean
  /** Said when it is done. */
  thanks?: string
  /** Call it for every frame while the job runs and a moment longer. */
  update?(seconds: number): void
  /** What can be done from where the player stands, if they are on foot. */
  deed?(): Deed | undefined
  /** What belongs to the job in the village; only while it runs. */
  items?(time: number): Item[]
  lamps?(time: number): Lamp[]
  /** Water, smoke and the like, above everything on the ground. */
  paint?(paint: Paint, time: number): void
  /** It is over or was cancelled. */
  end?(): void
}

/** The jobs of a vehicle. */
export interface Trade {
  /** Under this name jobs are counted in the saved game and paid, see `PAY.jobs`. */
  name: string
  kinds: readonly KindName[]
  /** A job for someone at this place, or null if there is none now. */
  next(from: Spot): Job | null
}

export interface JobSurroundings {
  man: Spot
  /** What the player drives. */
  driven(): KindName | null
  /** Is the player on foot, not even beside another one who drives? */
  walking(): boolean
  /** Leads the player to a job, or no longer if there is none. */
  lead(job: Job | null): void
  /** Counts the job and returns how many Taler there are for it. */
  pay(trade: string): number
  say(text: string): void
  /** The player has given up the job. */
  dropped?(job: Job): void
}

/** What was done stays to be seen for so many seconds. */
const LINGER = 9
/** An offer is looked for again after so many seconds, because the player has moved on. */
const STALE = 45

/**
 * Offers jobs to whoever drives a vehicle that has some. None begins by itself, and
 * only one runs at a time. It goes on when the player gets out.
 */
export class Jobs {
  /** The job that the player has taken on. */
  current: Job | null = null
  /** The job that could be taken on now. */
  offer: Job | null = null
  private readonly around: JobSurroundings
  private readonly trades: Trade[] = []
  /** Whose jobs the offer and the current job are. */
  private offering?: Trade
  private trade?: Trade
  private age = 0
  private led?: Spot
  private last: { job: Job; left: number } | null = null

  constructor(around: JobSurroundings) {
    this.around = around
  }

  add(trade: Trade) {
    this.trades.push(trade)
  }

  /** Call it for every frame, after the player has moved. */
  update(seconds: number) {
    const { last } = this
    if (last) {
      last.job.update?.(seconds)
      last.left -= seconds
      if (last.left <= 0) this.last = null
    }
    if (this.current) this.run(this.current, seconds)
    else this.look(seconds)
  }

  /** The player takes on what is offered. */
  accept() {
    const { offer } = this
    if (this.current || !offer) return
    this.current = offer
    this.trade = this.offering
    this.last = this.offer = null
    this.led = { ...offer.at }
    this.around.lead(offer)
    this.around.say(offer.text)
  }

  /** The player does not want to go on with the job. */
  cancel() {
    const job = this.current
    if (!job) return
    this.stop(job)
    this.around.dropped?.(job)
    this.around.say('Job abgebrochen.')
  }

  /** What can be done for the job from here. */
  get deed(): Deed | undefined {
    return this.around.walking() ? this.current?.deed?.() : undefined
  }

  /** The jobs that are to be seen. */
  get shown(): Job[] {
    return [this.current, this.last?.job].filter((job) => !!job)
  }

  private run(job: Job, seconds: number) {
    job.update?.(seconds)
    const state = job.state()
    if (state === 'open') {
      const { led } = this
      if (led && led.x === job.at.x && led.y === job.at.y) return
      this.led = { ...job.at }
      this.around.lead(job)
      this.around.say(job.text)
      return
    }
    const { trade } = this
    this.stop(job)
    if (state === 'gone')
      return this.around.say(`${job.title}: Das hat sich schon erledigt.`)
    this.last = { job, left: LINGER }
    const coins = this.around.pay(trade!.name)
    this.around.say(
      [job.thanks ?? 'Job erledigt!', coins && `+${coins} Taler`]
        .filter(Boolean)
        .join(' '),
    )
  }

  private stop(job: Job) {
    this.current = null
    this.trade = this.led = undefined
    this.age = Infinity
    this.around.lead(null)
    job.end?.()
  }

  /** Looks for something to offer. */
  private look(seconds: number) {
    const kind = this.around.driven(),
      trade = kind ? this.trades.find((t) => t.kinds.includes(kind)) : undefined
    this.age += seconds
    if (!trade) {
      this.offer = null
      this.offering = undefined
      return
    }
    if (trade === this.offering && this.age < STALE)
      if (!this.offer || this.offer.state() === 'open') return
    this.offering = trade
    this.age = 0
    this.offer = trade.next(this.around.man)
  }
}
