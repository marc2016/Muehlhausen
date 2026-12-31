import type { Look } from '../map/art'
import type { Walker } from '../map/player'
import type { Player, Position } from './connection'

/** Others are shown this many milliseconds late, so that they move evenly. */
const DELAY = 150
/** Whoever is further away than this many units appears there at once. */
const JUMP = 200

interface Track {
  /** What the server said and when, the oldest first. */
  heard: (Position & { time: number })[]
  walker: Walker
}

/** The other players between the positions that the server sends. */
export class Others {
  private readonly tracks = new Map<number, Track>()
  private last = 0

  /** Takes the list of all players; `self` is the id of this one. */
  receive(players: Player[], self: number | null, time: number) {
    const gone = new Set(this.tracks.keys())
    for (const { id, x, y, side } of players) {
      if (id === self) continue
      gone.delete(id)
      const track = this.tracks.get(id)
      if (!track)
        this.tracks.set(id, {
          heard: [{ x, y, side, time }],
          walker: { x, y, side, step: 0 },
        })
      else track.heard.push({ x, y, side, time })
    }
    for (const id of gone) this.tracks.delete(id)
  }

  /** Where the others are to be shown at this time. */
  at(time: number): Map<number, Walker> {
    const shown = time - DELAY,
      seconds = Math.min(0.1, Math.max(0, time - this.last) / 1000),
      walkers = new Map<number, Walker>()
    this.last = time
    for (const [id, { heard, walker }] of this.tracks) {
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
        moved = Math.hypot(x - walker.x, y - walker.y) > 0.01
      // The legs move as fast as those of the player's own figure.
      walker.step = moved ? walker.step + seconds * 8 : 0
      walker.x = x
      walker.y = y
      walker.side = part > 0 ? to.side : from.side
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

/** The clothes of another player: the same for everybody who sees them. */
export function lookOf(id: number): Look {
  const [hair, hl] = HAIR[id % HAIR.length]
  return {
    skin: SKIN[id % SKIN.length],
    hair,
    hl,
    // No red shirt and no scarf: those are for the player's own figure.
    shirt: SHIRTS[id % SHIRTS.length],
    pants: PANTS[Math.floor(id / 2) % PANTS.length],
    shoe: '#3a2a20',
  }
}
