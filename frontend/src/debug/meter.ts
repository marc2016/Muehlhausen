/** What the work of a frame is split into, in the order in which it is shown. */
export const PARTS = [
  'Bewegung',
  'Tiere und Passanten',
  'Fahrzeuge',
  'Boden',
  'Häuser und Dinge',
  'Licht, Wasser, Schnee',
  'Minikarte',
  'Übriges Spiel',
  'Ausgabe',
] as const
export type Part = (typeof PARTS)[number]

/** Longer frames are felt as a stutter, in milliseconds. */
export const STUTTER = 50
/** The figures are about this many milliseconds. */
const WINDOW = 5000

interface Frame {
  end: number
  length: number
  /** Milliseconds for each of the parts. */
  parts: number[]
}

/** Stutters in one street. */
export interface Spot {
  street: string
  count: number
  longest: number
  /** What took most of the longest one; null if it was not the game itself. */
  part: Part | null
}

/** How the last seconds went. Lengths are in milliseconds. */
export interface Figures {
  /** Frames per second, or null before the first whole frame. */
  fps: number | null
  longest: number
  stutters: number
  /** What took most of the longest frame; null if it was not the game itself. */
  longestPart: Part | null
  /** The game's own work in a frame, on average. */
  work: number
  parts: Record<Part, number>
  /** Since the display was opened, the worst first. */
  spots: Spot[]
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** The part that explains a slow frame, unless most of it passed outside the game. */
function culprit({ length, parts }: Frame): Part | null {
  if (sum(parts) < length / 2) return null
  return PARTS[parts.indexOf(Math.max(...parts))]
}

/** Takes the time of frames and of the parts of the work in them. */
export class Meter {
  private on = false
  private begun: number | null = null
  private last = 0
  private parts: number[] = PARTS.map(() => 0)
  private frames: Frame[] = []
  private readonly spots = new Map<string, Spot>()
  private readonly now: () => number

  constructor(now = () => performance.now()) {
    this.now = now
  }

  start() {
    this.on = true
    this.frames = []
    this.spots.clear()
    this.skip()
  }

  stop() {
    this.on = false
  }

  /** The frame that is running does not count, because the page was hidden. */
  skip() {
    this.begun = null
  }

  /** A frame begins, and the one before it ends. */
  begin(street: () => string) {
    if (!this.on) return
    const now = this.now()
    if (this.begun !== null) this.end(now, now - this.begun, street)
    this.begun = this.last = now
    this.parts = PARTS.map(() => 0)
  }

  /** The time since the last mark went into this part. */
  mark(part: Part) {
    if (!this.on || this.begun === null) return
    const now = this.now()
    this.parts[PARTS.indexOf(part)] += now - this.last
    this.last = now
  }

  private end(end: number, length: number, street: () => string) {
    const frame = { end, length, parts: this.parts }
    this.frames.push(frame)
    while (this.frames[0].end < end - WINDOW) this.frames.shift()
    if (length <= STUTTER) return
    const name = street(),
      spot = this.spots.get(name) ?? {
        street: name,
        count: 0,
        longest: 0,
        part: null,
      }
    spot.count++
    if (length > spot.longest) {
      spot.longest = length
      spot.part = culprit(frame)
    }
    this.spots.set(name, spot)
  }

  figures(): Figures {
    const { frames } = this,
      count = frames.length || 1,
      worst = frames.reduce<Frame | undefined>(
        (a, b) => (a && a.length >= b.length ? a : b),
        undefined,
      ),
      means = PARTS.map((_, i) => sum(frames.map((f) => f.parts[i])) / count)
    return {
      fps: worst
        ? (1000 * frames.length) / sum(frames.map((f) => f.length))
        : null,
      longest: worst?.length ?? 0,
      stutters: frames.filter((f) => f.length > STUTTER).length,
      longestPart: worst ? culprit(worst) : null,
      work: sum(means),
      parts: Object.fromEntries(
        PARTS.map((part, i) => [part, means[i]]),
      ) as Figures['parts'],
      spots: [...this.spots.values()].sort((a, b) => b.longest - a.longest),
    }
  }
}

/** The one that measures the game. */
export const meter = new Meter()
