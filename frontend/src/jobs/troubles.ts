import { M } from '../map/map'
import type { Walker } from '../map/player'
import type { Spot } from '../play/spots'
import type { Job, Jobs, Trade } from './jobs'
import { distance, type Village } from './places'

/** Who can be called when something has happened. */
export type Helpers = 'fire' | 'police' | 'craft'

/** After so many seconds something else happens, if nobody sees this one vanish. */
const OLD = 900
/** The same once the player is so far away. */
const GONE = 900 * M
/** So many seconds after the start, and between two that are to be found. */
const FIRST = 1
const APART = 0.5
/** It is quiet for so long after something was done. */
const PAUSE = 20
/** If no place was found, one is looked for again after so many seconds. */
const AGAIN = 5
/** What was done stays to be seen for so many seconds. */
const LINGER = 9
/** So far away somebody else is heard at work. */
const HEARD = 30 * M

interface Place {
  trade: Trade
  job: Job | null
  /** Who works there instead of the player. */
  helper: Walker | null
  /** Somebody was called and is coming. */
  called: boolean
  /** The player has made it their job. */
  taken: boolean
  age: number
  /** Seconds until something happens again. */
  wait: number
  last: { job: Job; left: number } | null
}

/**
 * What happens in the village without anybody having asked for a job: always one
 * thing for each of those who can be called. It is a job like any other, done by the
 * player or by somebody who was called and then takes the place of the player in it.
 */
export class Troubles {
  private readonly places = new Map<Helpers, Place>()
  private readonly village: Village
  private readonly jobs: () => Jobs

  constructor(
    village: Village,
    trades: Record<Helpers, (village: Village) => Trade>,
    jobs: () => Jobs,
  ) {
    this.village = village
    this.jobs = jobs
    Object.entries(trades).forEach(([name, trade], i) => {
      const place: Place = {
        // What is looked for needs to know the place, and the place what was found.
        trade: undefined!,
        job: null,
        helper: null,
        called: false,
        taken: false,
        age: 0,
        wait: FIRST + i * APART,
        last: null,
      }
      place.trade = trade(this.around(place))
      this.places.set(name as Helpers, place)
    })
  }

  /** What has happened for them and waits for somebody. */
  open(name: Helpers): Job | null {
    const { job, taken } = this.places.get(name)!
    return taken ? null : job
  }

  /** A trade that first offers what has happened in the village. */
  first(name: Helpers, trade: Trade): Trade {
    return {
      ...trade,
      next: (from) => {
        const { job, called } = this.places.get(name)!
        return (!called && job) || trade.next(from)
      },
    }
  }

  /** Somebody was called, or comes no more. */
  call(name: Helpers, called: boolean) {
    const place = this.places.get(name)!
    place.called = called
    if (!called) place.helper = null
  }

  /** Somebody is there and does what the player would do. */
  lend(name: Helpers, helper: Walker) {
    this.places.get(name)!.helper = helper
  }

  /** The player is on the way there, so it does not go away. */
  keep(name: Helpers) {
    this.places.get(name)!.age = 0
  }

  /** Those who were called have done it. */
  solved(name: Helpers) {
    const place = this.places.get(name)!,
      { job } = place
    this.call(name, false)
    if (!job) return
    job.end?.()
    place.last = { job, left: LINGER }
    this.clear(place, PAUSE)
  }

  /** What is to be seen, without what the player has made their job. */
  get shown(): Job[] {
    return [...this.places.values()].flatMap(({ job, taken, last }) => [
      ...(job && !taken ? [job] : []),
      ...(last ? [last.job] : []),
    ])
  }

  /** Call it for every frame, after the jobs. */
  update(seconds: number, hidden: (at: Spot) => boolean) {
    const { man } = this.village,
      { current, offer } = this.jobs()
    // Looking for a place takes a while, so only one is looked for at a time.
    let looked = false
    for (const place of this.places.values()) {
      const { last } = place
      if (last) {
        last.job.update?.(seconds)
        last.left -= seconds
        if (last.left <= 0) place.last = null
      }
      const { job } = place
      if (!job) {
        place.wait -= seconds
        if (place.wait > 0 || looked) continue
        looked = true
        place.job = place.trade.next(man)
        place.age = 0
        place.wait = AGAIN
        continue
      }
      if (job === current) {
        place.taken = true
        continue
      }
      if (place.taken) {
        // Done or given up; the jobs still show what there is to be seen.
        this.clear(place, PAUSE)
        continue
      }
      job.update?.(seconds)
      place.age += seconds
      if (place.called || job === offer) continue
      if (place.age < OLD && distance(man, job.at) < GONE) continue
      if (!hidden(job.at)) continue
      job.end?.()
      this.clear(place, 0)
    }
  }

  private clear(place: Place, wait: number) {
    Object.assign(place, { job: null, taken: false, age: 0, wait })
  }

  /** The village as a job sees it that the player or somebody else may do. */
  private around(place: Place): Village {
    const { village } = this,
      who = () => place.helper ?? village.man,
      mine = () => !!place.job && this.jobs().current === place.job
    return {
      ...village,
      man: new Proxy(village.man, {
        get: (_, key) => Reflect.get(who(), key),
        set: (_, key, value) => Reflect.set(who(), key, value),
      }),
      walking: () => !!place.helper || (mine() && village.walking()),
      unmarked: () => !mine(),
      helped: () => !!place.helper,
      sound: (effect, volume = 1) => {
        const { helper } = place,
          far = helper ? distance(helper, village.man) / HEARD : 0
        village.sound(effect, volume * Math.max(0, 1 - far))
      },
      say: (text) => {
        if (!place.helper) village.say(text)
      },
    }
  }
}
