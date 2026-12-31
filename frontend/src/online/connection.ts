import type { Camp, Pose } from '../camp/camp'
import type { TimeNews } from '../map/calendar'
import type { MarkNews } from '../marks/marks'
import type { GearSeen } from '../gear/gear'
import type { Side } from '../map/player'
import { wrap } from '../vehicles/drive'

/** What a player drives. All games number the vehicles in the same way. */
export interface Ride {
  vehicle: number
  angle: number
  /** Are its blue lights on? */
  blue?: true
  /** Is it in the air? */
  air?: true
  /** Is the machine down that it pulls, or that it is? */
  work?: true
  /** The trailer behind it, and the direction of that. */
  trailer?: number
  trailerAngle?: number
  /** The car on a tow truck. */
  load?: {
    vehicle: number
    /** 0 is on the ground, 1 on the bed. */
    part: number
    /** Does it point to the back of the truck? */
    turned?: true
  }
}

/** Where a player is, in the units of the map. */
export interface Position {
  x: number
  y: number
  side: Side
  ride?: Ride
  gear?: GearSeen
  /** The player's camp, and what they do at one. */
  camp?: Camp
  pose?: Pose
  /** In the air on foot. */
  jump?: true
}

/** Another player, or this one, as the server knows them. */
export interface Player extends Position {
  id: number
}

/** A player and the avatar that they have built, if any. */
export interface Dressed {
  id: number
  avatar?: unknown
}

/** Hears where everybody is; `players` is null without a connection. */
type Listener = (players: Player[] | null, self: number | null) => void

type News = TimeNews & { type: 'time' }

const isTime = (message: { type: string }): message is News =>
  message.type === 'time'

/** Milliseconds between two messages. */
const PAUSE = 100
/** An angle in half a degree or less. */
const fine = (angle: number) => Math.round(wrap(angle) * 128) / 128
const LONGEST_WAIT = 30_000

/** The server closes with this code when the player has to sign in again. */
const SIGNED_OUT = 4001

/** The connection to the village on the server. It comes back on its own. */
export class Connection {
  private readonly listen: Listener
  private readonly signedOut: () => void
  private readonly time?: (news: TimeNews) => void
  private readonly dress?: (all: Dressed[]) => void
  /** Hears what players change in the village, or null when the connection is lost. */
  onMarks?: (news: MarkNews | null) => void
  private socket?: WebSocket
  private self: number | null = null
  private sent = { text: '', time: -Infinity }
  private wait = 1000
  private timer?: ReturnType<typeof setTimeout>

  /**
   * `signedOut` is called when the player's account is blocked, deleted or needs a new
   * sign-in, `time` when the server tells the time in the village, and `dress` when it
   * tells what everybody looks like.
   */
  constructor(
    listen: Listener,
    signedOut: () => void,
    time?: (news: TimeNews) => void,
    dress?: (all: Dressed[]) => void,
  ) {
    this.listen = listen
    this.signedOut = signedOut
    this.time = time
    this.dress = dress
    this.open()
  }

  /** Tells the server where the player is. May be called for every frame. */
  send({ x, y, side, ride, gear, camp, pose, jump }: Position) {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    const now = performance.now()
    if (now - this.sent.time < PAUSE) return
    const tenth = (value: number) => Math.round(value * 10) / 10,
      text = JSON.stringify({
        type: 'move',
        x: tenth(x),
        y: tenth(y),
        side,
        ride: ride && {
          ...ride,
          angle: fine(ride.angle),
          trailerAngle: ride.trailerAngle && fine(ride.trailerAngle),
        },
        gear,
        camp,
        pose,
        jump,
      })
    if (text === this.sent.text) return
    this.socket.send(text)
    this.sent = { text, time: now }
  }

  /** Tells the server that the player has changed something in the village. */
  mark(kind: string, sort: number, x: number, y: number) {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    this.socket.send(JSON.stringify({ type: 'mark', kind, sort, x, y }))
  }

  close() {
    clearTimeout(this.timer)
    const { socket } = this
    this.socket = undefined
    socket?.close()
  }

  private open() {
    const url = new URL('/api/play', location.href)
    url.protocol = url.protocol.replace('http', 'ws')
    let socket: WebSocket
    try {
      socket = new WebSocket(url)
    } catch {
      // Safari throws where the page may not connect; the player stays alone.
      return
    }
    this.socket = socket
    socket.onmessage = ({ data }) => {
      if (socket === this.socket) this.receive(JSON.parse(data as string))
    }
    // Also called when the connection could not be opened.
    socket.onclose = ({ code }) => {
      if (socket !== this.socket) return
      this.self = null
      this.sent = { text: '', time: -Infinity }
      this.listen(null, null)
      this.onMarks?.(null)
      if (code === SIGNED_OUT) return this.signedOut()
      this.timer = setTimeout(() => this.open(), this.wait)
      this.wait = Math.min(LONGEST_WAIT, this.wait * 2)
    }
  }

  private receive(
    message:
      | { type: string; id?: number; players?: Player[]; looks?: Dressed[] }
      | (MarkNews & { type: 'marks' })
      | News,
  ) {
    if (isTime(message)) this.time?.(message)
    else if ('marks' in message) this.onMarks?.(message)
    else if (message.type === 'welcome') {
      this.self = message.id!
      this.wait = 1000
    } else if (message.type === 'players')
      this.listen(message.players!, this.self)
    else if (message.type === 'looks') this.dress?.(message.looks!)
  }
}
