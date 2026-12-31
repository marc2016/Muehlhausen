import { lookFrom, readAvatar } from '../avatar/avatar'
import type { Camp, Pose } from '../camp/camp'
import type { GearSeen } from '../gear/gear'
import type { Look } from '../map/art'
import { fall, jump, jumping, SPEED, type Walker } from '../map/player'
import { SPRINT } from '../map/stamina'
import { wrap } from '../vehicles/drive'
import type {
  Dressed,
  FreightNews,
  HorseNews,
  Player,
  Position,
  Ride,
} from './connection'

/** Others are shown this many milliseconds late, so that they move evenly. */
const DELAY = 150
/** Whoever is further away than this many units appears there at once. */
const JUMP = 200

/** Another player as they are to be shown. */
export interface Guest extends Walker {
  ride?: Ride
  gear?: GearSeen
  camp?: Camp
  pose?: Pose
  /** The id of the driver with whom they ride along. */
  aboard?: number
  horses?: HorseNews
  /** Where they are in a room, if they are in one that players share. */
  inside?: { x: number; y: number }
  freight?: FreightNews
}

/** Somebody else in the village: who they are and where they were last. */
export interface Present {
  account: number
  name: string
  look: Look
  x: number
  y: number
  ride?: Ride
  /** The name of the driver with whom they ride along. */
  driver?: string
}

interface Track {
  /** What the server said and when, the oldest first. */
  heard: (Position & { time: number })[]
  walker: Guest
  /** Was the player in the air when last looked at? */
  jumped?: boolean
}

const between = (a = 0, b = 0, part: number) => a + wrap(b - a) * part

/** What is driven on the way from one position to the next. */
function riding(from: Position, to: Position, part: number) {
  const a = from.ride,
    b = to.ride
  if (!a || !b || a.vehicle !== b.vehicle) return part > 0 ? b : a
  const ride = { ...b, angle: between(a.angle, b.angle, part) }
  if (b.trailer !== undefined && a.trailer === b.trailer)
    ride.trailerAngle = between(a.trailerAngle, b.trailerAngle, part)
  if (a.load && b.load?.vehicle === a.load.vehicle)
    ride.load = {
      ...b.load,
      part: a.load.part + (b.load.part - a.load.part) * part,
    }
  ride.pushed = b.pushed?.map((one) => {
    const old = a.pushed?.find(({ vehicle }) => vehicle === one.vehicle)
    if (!old) return one
    return {
      ...one,
      x: old.x + (one.x - old.x) * part,
      y: old.y + (one.y - old.y) * part,
      angle: between(old.angle, one.angle, part),
    }
  })
  return ride
}

/** Where somebody is in a room on the way from one position to the next. */
function indoors(
  { inside: a }: Position,
  { inside: b }: Position,
  part: number,
) {
  if (!a || !b) return part > 0 ? b : a
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }
}

/** The other players between the positions that the server sends. */
export class Others {
  private readonly tracks = new Map<number, Track>()
  private last = 0
  /** The id of this player, or null without a connection. */
  self: number | null = null
  /** What each player looks like, and which avatar that is. */
  private looks = new Map<number, { look: Look; from: string }>()

  private names = new Map<number, string | undefined>()
  private accounts = new Map<number, number | undefined>()

  /** Takes the names and avatars of all players; without one the game chooses the clothes. */
  dress(all: Dressed[]) {
    this.names = new Map(all.map(({ id, name }) => [id, name]))
    this.accounts = new Map(all.map(({ id, account }) => [id, account]))
    this.looks = new Map(
      all.map(({ id, avatar }) => {
        const from = JSON.stringify(avatar ?? null),
          before = this.looks.get(id),
          built = readAvatar(avatar)
        return [
          id,
          // The same look stays the same object, so that nothing is drawn again.
          before?.from === from
            ? before
            : { from, look: built ? lookFrom(built) : lookOf(id) },
        ]
      }),
    )
  }

  /** The nickname of a player. */
  name(id: number): string | undefined {
    return this.names.get(id)
  }

  /** The number of a player's account. */
  account(id: number): number | undefined {
    return this.accounts.get(id)
  }

  /**
   * Everybody else in the village, each account once. Unlike `at`, this is right
   * also while nothing is drawn, such as in a house.
   */
  present(own?: number): Present[] {
    const found = new Map<number, Present>()
    for (const [id, { heard }] of this.tracks) {
      const account = this.accounts.get(id),
        name = this.names.get(id)
      if (!account || !name || account === own || found.has(account)) continue
      const { x, y, ride, aboard } = heard[heard.length - 1],
        driver = aboard === undefined ? undefined : this.names.get(aboard)
      found.set(account, {
        account,
        name,
        look: this.look(id),
        x,
        y,
        ride,
        driver,
      })
    }
    return [...found.values()]
  }

  look(id: number): Look {
    let known = this.looks.get(id)
    if (!known) this.looks.set(id, (known = { from: 'null', look: lookOf(id) }))
    return known.look
  }

  /** Takes the list of all players; `self` is the id of this one. */
  receive(players: Player[], self: number | null, time: number) {
    this.self = self
    const gone = new Set(this.tracks.keys())
    for (const { id, ...at } of players) {
      if (id === self) continue
      gone.delete(id)
      const track = this.tracks.get(id)
      if (track) track.heard.push({ ...at, time })
      else {
        const {
          x,
          y,
          side,
          ride,
          gear,
          camp,
          pose,
          aboard,
          horses,
          inside,
          freight,
        } = at
        this.tracks.set(id, {
          heard: [{ ...at, time }],
          walker: {
            x,
            y,
            side,
            ride,
            gear,
            camp,
            pose,
            aboard,
            horses,
            inside,
            freight,
            step: 0,
          },
        })
      }
    }
    for (const id of gone) this.tracks.delete(id)
  }

  /** Where the others are to be shown at this time. */
  at(time: number): Map<number, Guest> {
    const shown = time - DELAY,
      seconds = Math.min(0.1, Math.max(0, time - this.last) / 1000),
      walkers = new Map<number, Guest>()
    this.last = time
    for (const [id, track] of this.tracks) {
      const { heard, walker } = track
      while (heard.length > 1 && heard[1].time <= shown) heard.shift()
      const [from, to = from] = heard,
        far = Math.hypot(to.x - from.x, to.y - from.y) > JUMP,
        // After a rest the last position is old: the way began one message ago.
        start = Math.max(from.time, to.time - 100),
        part =
          to === from || far
            ? 0
            : Math.min(
                1,
                Math.max(0, (shown - start) / (to.time - start || 1)),
              ),
        x = from.x + (to.x - from.x) * part,
        y = from.y + (to.y - from.y) * part,
        inside = indoors(from, to, part),
        way =
          inside && walker.inside
            ? Math.hypot(inside.x - walker.inside.x, inside.y - walker.inside.y)
            : Math.hypot(x - walker.x, y - walker.y),
        moved = way > 0.01,
        // Between walking and sprinting: whoever sprints moves the legs faster.
        pace = Math.max(1, Math.min(SPRINT, way / (seconds * SPEED || 1)))
      // Only the start of a jump comes from the server: its messages are too rare.
      fall(walker, seconds)
      if (from.jump && !track.jumped) jump(walker)
      track.jumped = !!from.jump
      // The legs move as fast as those of the player's own figure.
      if (!jumping(walker) || !moved)
        walker.step = moved ? walker.step + seconds * 8 * pace : 0
      walker.x = x
      walker.y = y
      walker.inside = inside
      walker.side = part > 0 ? to.side : from.side
      walker.ride = riding(from, to, part)
      ;({
        gear: walker.gear,
        camp: walker.camp,
        pose: walker.pose,
        aboard: walker.aboard,
        horses: walker.horses,
        freight: walker.freight,
      } = part > 0 ? to : from)
      walkers.set(id, walker)
    }
    return walkers
  }
}

const SHIRTS = ['#3f8f6b', '#4a78c2', '#d9a531', '#8a5bb0', '#e8e2d0']
const HAIR = [
  ['#2f2320', '#5a4238'],
  ['#d9b25a', '#f2d68a'],
  ['#9a3f1f', '#c9632f'],
  ['#8d8a86', '#b9b6b1'],
]
const SKIN = ['#f2b88c', '#c98a5e', '#8d5a3a']
const PANTS = ['#4a4a55', '#6b4a32', '#2f4a6b']

/** The clothes of a player without an avatar: the same for everybody who sees them. */
export function lookOf(id: number): Look {
  const [hair, hl] = HAIR[id % HAIR.length]
  return {
    skin: SKIN[id % SKIN.length],
    hair,
    hl,
    // No red shirt and no scarf: those are for the usual own figure.
    shirt: SHIRTS[id % SHIRTS.length],
    pants: PANTS[Math.floor(id / 2) % PANTS.length],
    shoe: '#3a2a20',
  }
}
