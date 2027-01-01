import { BELOW_FEET, LOOKS, type Tool, withTool } from '../crafts/trades'
import type { Craft } from '../crafts/trades'
import { Pictures } from '../jobs/art'
import type { Job } from '../jobs/jobs'
import type { Helpers, Troubles } from '../jobs/troubles'
import type { Look } from '../map/art'
import { footway } from '../map/footway'
import type { View } from '../map/life'
import { type GameMap, type Item, M } from '../map/map'
import type { Side, Walker } from '../map/player'
import { pose } from '../map/poses'
import type { Fleet } from '../vehicles/fleet'
import type { KindName } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import type { Spot } from '../vehicles/roads'
import type { Traffic } from '../vehicles/traffic'
import { approach, outside } from './route'
import { NEAR } from './sweeper'
import { Visit } from './visit'

/** What is so far out of view may leave its place. */
const HIDDEN = 8 * M
/** So many seconds after the call they set out. */
const WAIT = 5
/** Held up so near to the place for so long, they walk from there. */
const CLOSE = 30 * M
const HELD = 4
/** They ask the player to let them by from so near. */
const ROOM = 10 * M
/** After so many seconds on the way, or at work, something has gone wrong. */
const LATE = 120
const STUCK = 45
/** Units per second on foot. */
const PACE = 62
/** Seconds between two things they do, and until they go back. */
const BEAT = 1.3
const REST = 1.4
/** How many places are looked at for the way on foot. */
const TRIES = 9000

const FIREFIGHTER: Look = {
  skin: '#f0b48a',
  hair: '#4a2c1c',
  hl: '#6e4630',
  shirt: '#2f3a5c',
  pants: '#2a3350',
  shoe: '#1f1a20',
  top: 'vest',
  vest: '#e8d23a',
  hat: '#f2ead8',
  headgear: 'helmet',
}
const OFFICER: Look = {
  skin: '#8a5a3a',
  hair: '#241a1c',
  hl: '#4a3a3c',
  shirt: '#2f5fa8',
  pants: '#26304a',
  shoe: '#1f1a20',
  top: 'jacket',
  hat: '#26406e',
  headgear: 'peaked',
  cut: 'tail',
}

/** Who mends what, by the kind of the job. */
const CRAFTS: Record<string, { craft: Craft; tool: Tool }> = {
  fence: { craft: 'joiner', tool: 'hammer' },
  lamp: { craft: 'electrician', tool: 'screwdriver' },
  tiles: { craft: 'roofer', tool: 'hammer' },
  pipe: { craft: 'plumber', tool: 'wrench' },
}

/** For the fire brigade a narrow street may be nearer only by this to be the better one. */
const LADDER = 20 * M

interface Crew {
  name: Helpers
  title: string
  kinds: readonly KindName[]
  /** What is shown while nobody is on the way. */
  sample: Pick<Vehicle, 'kind' | 'colour'>
  vehicle: string
  /** As the beginning of a sentence. */
  who: string
  come: 'kommt' | 'kommen'
  /** In the same order as above: singular or plural. */
  are: 'ist' | 'sind'
}

export const CREWS: readonly Crew[] = [
  {
    name: 'fire',
    title: 'Feuerwehr',
    kinds: ['fire'],
    sample: { kind: 'fire', colour: 0 },
    vehicle: 'Feuerwehrauto',
    who: 'Die Feuerwehr',
    come: 'kommt',
    are: 'ist',
  },
  {
    name: 'police',
    title: 'Polizei',
    kinds: ['police', 'policeVan'],
    sample: { kind: 'police', colour: 0 },
    vehicle: 'Polizeiauto',
    who: 'Die Polizei',
    come: 'kommt',
    are: 'ist',
  },
  {
    name: 'craft',
    title: 'Handwerker',
    kinds: ['van'],
    sample: { kind: 'van', colour: 1 },
    vehicle: 'Handwerkerwagen',
    who: 'Die Handwerker',
    come: 'kommen',
    are: 'sind',
  },
]

interface Village {
  map: GameMap
  fleet: Fleet
  traffic: Traffic
  troubles: Troubles
  /** Counts the report and returns how many Taler there are for it. */
  pay(): number
  say(text: string): void
  /** In seconds. */
  now(): number
  random(): number
}

interface Call {
  job: Job
  /** Where it was when they were called; a lost dog is led away from there. */
  at: Spot
  phase: 'waits' | 'comes' | 'walks' | 'works' | 'returns'
  since: number
  visit: Visit | null
  asked: boolean
  helper: Walker | null
  /** The way on foot, from the vehicle to the place. */
  way: Spot[]
  /** The point of the way that comes next. */
  next: number
  /** When the last thing was done. */
  beat: number
}

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/** The player calls the fire brigade, the police or craftspeople to a place. */
export class HelpCall {
  readonly crew: Crew
  private readonly village: Village
  private readonly pictures = new Pictures()
  private call: Call | null = null
  private man: Spot = { x: 0, y: 0 }
  private view: View = { x: 0, y: 0, w: 0, h: 0 }

  constructor(crew: Crew, village: Village) {
    this.crew = crew
    this.village = village
  }

  /** Who was called, and how far they still have to go. */
  get current() {
    const { call, vehicle } = this
    if (!call) return null
    return {
      title: call.job.title,
      phase: call.phase,
      vehicle,
      far: vehicle && far(vehicle, call.at),
      /** Once the player sees them, it is too late to call them off. */
      open: !vehicle || (call.phase === 'comes' && this.hidden(vehicle)),
    }
  }

  get vehicle(): Vehicle | null {
    return this.call?.visit?.vehicle ?? null
  }

  /** The nearest place where they are needed, and who would come. */
  offer() {
    const job = this.village.troubles.open(this.crew.name),
      idle = this.idle(),
      vehicle = idle.find((v) => this.hidden(v)) ?? null
    return {
      job,
      near: !!job && far(job.at, this.man) <= NEAR,
      vehicle,
      /** Otherwise one that stands right here, for the player to use. */
      here: vehicle ? null : (idle[0] ?? null),
    }
  }

  /** The player goes there. */
  led() {
    this.village.troubles.keep(this.crew.name)
  }

  /** Calls them to the place where the player is. */
  take(): boolean {
    if (this.call) return false
    const { village, crew } = this,
      { job, near, vehicle } = this.offer()
    if (!job || !near || !vehicle) return false
    if (!this.way(job.at, vehicle)) {
      village.say(`Dahin ${crew.come} ${lower(crew.who)} nicht.`)
      return false
    }
    this.call = {
      job,
      at: { ...job.at },
      phase: 'waits',
      since: village.now(),
      visit: null,
      asked: false,
      helper: null,
      way: [],
      next: 0,
      beat: 0,
    }
    village.troubles.call(crew.name, true)
    return true
  }

  /** Calls them off. False if the player sees them already. */
  cancel(): boolean {
    const { call, current } = this
    if (!call) return true
    if (!current!.open) return false
    this.over()
    if (call.visit) {
      call.visit.vehicle.blue = false
      this.village.fleet.dismiss(call.visit.vehicle)
    }
    return true
  }

  /** Call it for every frame in which the player is outside. */
  update(seconds: number, man: Spot, view: View) {
    this.man = { x: man.x, y: man.y }
    this.view = { x: view.x, y: view.y, w: view.w, h: view.h }
    const { call, village, crew } = this
    if (!call) return
    const { fleet, troubles, say, now } = village,
      { visit, job } = call,
      v = visit?.vehicle
    if (v && !fleet.hired.has(v)) {
      // Another player has it, or this one, who can do it now.
      v.blue = false
      if (call.phase === 'returns') troubles.solved(crew.name)
      else if (v !== fleet.driven)
        say(`${crew.who} ${crew.are} woanders im Einsatz.`)
      this.over()
      return
    }
    if (troubles.open(crew.name) !== job) return this.leave(call)
    const passed = now() - call.since
    if (call.phase === 'waits') {
      if (passed >= WAIT) this.setOut(call)
    } else if (call.phase === 'comes') this.come(call, passed)
    else if (call.phase === 'walks') {
      if (this.walk(call, seconds, job.reach)) this.next(call, 'works')
    } else if (call.phase === 'works') this.work(call, passed)
    else if (passed > REST && this.walk(call, seconds)) {
      troubles.solved(crew.name)
      this.leave(call)
    }
  }

  /** Whoever has got out of the vehicle. */
  items(): Item[] {
    const { call, pictures } = this,
      helper = call?.helper
    if (!helper) return []
    const { x, y, side, lift = { x: 0, y: 0 } } = helper,
      step = Math.floor(helper.step) % 4,
      craft = CRAFTS[call.job.id.split('-')[0]],
      passed = this.village.now() - call.beat,
      c =
        craft && call.phase === 'works'
          ? withTool(
              craft.craft,
              side,
              step,
              craft.tool,
              passed < 0.9 && Math.floor(passed / 0.22) % 2 === 1,
              '#ffffff',
            )
          : pose(craft ? LOOKS[craft.craft] : this.look, side, step),
      below = craft && call.phase === 'works' ? BELOW_FEET : 0
    return [pictures.at('helper', c, x + lift.x, y - lift.y + below, y)]
  }

  private get look() {
    return this.crew.name === 'fire' ? FIREFIGHTER : OFFICER
  }

  private next(call: Call, phase: Call['phase']) {
    call.phase = phase
    call.since = this.village.now()
  }

  private come(call: Call, passed: number) {
    const { village, crew } = this,
      { traffic, fleet, map, say, troubles } = village,
      visit = call.visit!,
      v = visit.vehicle,
      stood = traffic.standing(v)
    if (visit.there || (far(v, call.at) < CLOSE && stood > HELD)) {
      visit.holds = true
      const out = fleet.beside(v, true) ?? fleet.beside(v) ?? { x: v.x, y: v.y }
      // The way ends beside the place, on the grid.
      call.way = [...(footway(map, out, [call.at], TRIES) ?? [out]), call.at]
      call.next = 1
      call.helper = { ...out, side: 0, step: 0 }
      troubles.lend(crew.name, call.helper)
      this.next(call, 'walks')
    } else if (!call.asked && far(v, this.man) < ROOM && stood > HELD) {
      call.asked = true
      say(`${crew.who} ${crew.come} nicht an dir vorbei. Mach bitte Platz.`)
    } else if (passed > LATE) {
      say(`${crew.who} ${crew.come} nicht durch.`)
      this.leave(call)
    }
  }

  /** Goes on to the end of the way, or until so near. True once they are there. */
  private walk(call: Call, seconds: number, reach = 0): boolean {
    const { way } = call,
      helper = call.helper!
    let left = PACE * seconds
    while (left > 0) {
      const to = way[call.next]
      if (!to || (reach && far(helper, call.at) <= reach)) {
        helper.step = 0
        return true
      }
      const dx = to.x - helper.x,
        dy = to.y - helper.y,
        long = Math.hypot(dx, dy)
      if (long > 0.5)
        helper.side = (
          Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
        ) as Side
      if (long <= left) {
        Object.assign(helper, { x: to.x, y: to.y })
        call.next++
      } else {
        helper.x += (dx / long) * left
        helper.y += (dy / long) * left
      }
      left -= long
    }
    helper.step += seconds * 7
    return false
  }

  /** Does one thing after the other, as the player would. */
  private work(call: Call, passed: number) {
    const { village, crew } = this,
      { job, at } = call,
      helper = call.helper!,
      time = village.now()
    if (job.state() === 'done' || far(job.at, at) > 1) {
      const coins = village.pay()
      village.say(
        `${job.state() === 'done' && job.thanks ? job.thanks : `${crew.who} kümmert sich darum.`} Danke fürs Rufen! +${coins} Taler`,
      )
      helper.lift = undefined
      call.way = [
        { x: helper.x, y: helper.y },
        ...call.way.slice(0, call.next).reverse(),
      ]
      call.next = 1
      this.next(call, 'returns')
      return
    }
    if (passed > STUCK) {
      village.say(`${crew.who} ${crew.come} nicht heran.`)
      this.leave(call)
      return
    }
    if (time - call.beat < BEAT) return
    const deed = job.deed?.()
    if (!deed) return
    call.beat = time
    deed.run()
  }

  /** Those of the timetable would be missing there. */
  private idle() {
    const { fleet } = this.village,
      { kinds, sample } = this.crew,
      regulars = new Set(fleet.regulars.values())
    return fleet
      .idle(kinds)
      .filter((v) => !regulars.has(v))
      .sort(
        (a, b) => +(b.colour === sample.colour) - +(a.colour === sample.colour),
      )
  }

  private hidden(at: Spot) {
    return outside(this.view, at) > HIDDEN
  }

  private way(at: Spot, { size }: Vehicle) {
    // The ladder is on the engine, so it also takes a narrow street to get near.
    const narrow = this.crew.name === 'fire' ? LADDER : undefined
    return approach(
      this.village.traffic.roads,
      at,
      this.view,
      size.length,
      narrow,
    )
  }

  private setOut(call: Call) {
    const { village, crew } = this,
      v = this.idle().find((one) => this.hidden(one)),
      found = v && this.way(call.at, v)
    if (!found) {
      village.say(`${crew.who} ${crew.are} gerade nicht frei.`)
      this.over()
      return
    }
    const craft = CRAFTS[call.job.id.split('-')[0]]
    call.visit = new Visit(
      village,
      v,
      found,
      craft ? LOOKS[craft.craft] : this.look,
    )
    if (crew.name !== 'craft') v.blue = true
    this.next(call, 'comes')
  }

  private over() {
    this.call = null
    this.village.troubles.call(this.crew.name, false)
  }

  /** They drive on, and later their vehicle stands at its place again. */
  private leave({ visit }: Call) {
    this.over()
    if (!visit) return
    visit.vehicle.blue = false
    visit.leave(this.hidden(visit.vehicle))
  }
}

const lower = (text: string) => text[0].toLowerCase() + text.slice(1)
