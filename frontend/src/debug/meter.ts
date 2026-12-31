/** What the work of a frame is split into, in the order in which it is shown. */
export const PARTS = [
  'Bewegung',
  'Tiere und Passanten',
  'Fahrzeuge',
  'Boden',
  'Häuser und Dinge',
  'Licht, Wasser, Schnee',
  'Namen',
  'Minikarte',
  'Übriges Spiel',
  'Ausgabe',
] as const
export type Part = (typeof PARTS)[number]

/** Longer frames are felt as a stutter, in milliseconds. */
export const STUTTER = 50
/** Only waits longer than this can be pauses of the browser, in milliseconds. */
export const PAUSE = 1000
/** So often the page shows that it is not frozen, in milliseconds. */
export const BEAT = 100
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
  /** The map was still dark, so that nobody saw it. */
  loading: boolean
}

/** Times in which the browser asked for no frames although the page was not frozen. */
export interface Pauses {
  count: number
  longest: number
  /** How many of them passed while another window was in use. */
  away: number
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
  /** Since the display was opened. */
  pauses: Pauses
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
  private pauses: Pauses = { count: 0, longest: 0, away: 0 }
  /** The last sign that the page is not frozen, and the longest wait for one in this frame. */
  private alive = 0
  private silence = 0
  private away = false
  private loading = false
  private readonly now: () => number

  constructor(now = () => performance.now()) {
    this.now = now
  }

  start() {
    this.on = true
    this.frames = []
    this.spots.clear()
    this.pauses = { count: 0, longest: 0, away: 0 }
    this.skip()
  }

  stop() {
    this.on = false
  }

  /** The frame that is running does not count, because the page was hidden. */
  skip() {
    this.begun = null
  }

  /**
   * A timer went off, so the page is not frozen, even if the browser asks for no frames.
   * `away` says that another window is in use.
   */
  beat(away: boolean) {
    if (!this.on || this.begun === null) return
    this.stir(this.now())
    this.away ||= away
  }

  private stir(now: number) {
    this.silence = Math.max(this.silence, now - this.alive)
    this.alive = now
  }

  /** A frame begins, and the one before it ends. `loading` says that the map is still dark. */
  begin(street: () => string, loading = false) {
    if (!this.on) return
    const now = this.now()
    if (this.begun !== null) {
      this.stir(now)
      this.end(now, now - this.begun, street)
    }
    this.begun = this.last = this.alive = now
    this.silence = 0
    this.away = false
    this.loading = loading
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
    // Timers may go off only once a second in a covered window, but in a frozen page
    // none does. What the game itself did still counts.
    if (length > PAUSE && this.silence < length / 2) {
      this.pauses.count++
      this.pauses.longest = Math.max(this.pauses.longest, length)
      if (this.away) this.pauses.away++
      length = sum(this.parts)
      if (length <= STUTTER) return
    }
    const frame = { end, length, parts: this.parts }
    this.frames.push(frame)
    while (this.frames[0].end < end - WINDOW) this.frames.shift()
    if (length <= STUTTER) return
    const { loading } = this,
      name = loading ? 'Aufbau der Karte' : street(),
      spot = this.spots.get(name) ?? {
        street: name,
        count: 0,
        longest: 0,
        part: null,
        loading,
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
      pauses: { ...this.pauses },
    }
  }
}

/** The one that measures the game. */
export const meter = new Meter()
