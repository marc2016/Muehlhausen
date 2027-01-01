import { isSignedIn, remindToSignIn } from '../account/account'
import type { Camp, Pose } from '../camp/camp'
import type { ChatNews, Circle } from '../chat/chat'
import type { TimeNews } from '../map/calendar'
import type { HaulNews } from '../farm/harvest'
import type { PlotNews } from '../farm/plots'
import type { BallNews, Kick } from '../football/football'
import type { MarkNews } from '../marks/marks'
import type { Toss } from '../snowballs/snowballs'
import type { GearSeen } from '../gear/gear'
import type { Side } from '../map/player'
import { fetchServerInfo } from '../server'
import { wrap } from '../vehicles/drive'
import type { GroupName } from '../vehicles/groups'
import { notice } from './notice'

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
  /** What it has just pushed aside, and where that is now. */
  pushed?: { vehicle: number; x: number; y: number; angle: number }[]
}

/** What a player does with horses. All games number them in the same way. */
export interface HorseNews {
  /** The horse that they lead. */
  lead?: number
  /** The trailer behind them, or the one that they opened last, and who is in it. */
  trailer?: number
  inside?: number[]
}

/** What a player has in open trailers. */
export interface FreightNews {
  /** What is seen of their things, by trailer; see `PILES`. */
  loads?: { trailer: number; piles: number[] }[]
  /** The trailer with a ramp behind them, or the one they loaded last, and what is on it. */
  deck?: number
  rides?: number[]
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
  /** Which kind of vehicle it is. The server only counts it. */
  drives?: GroupName
  /** In the air on foot. */
  jump?: true
  /** The id of the player in whose vehicle they ride along. */
  aboard?: number
  horses?: HorseNews
  /** Where they are in the room behind the door at which they stand. */
  inside?: { x: number; y: number }
  freight?: FreightNews
}

/** Another player, or this one, as the server knows them. */
export interface Player extends Position {
  id: number
}

/** A player, their nickname and the avatar that they have built, if any. */
export interface Dressed {
  id: number
  /** Servers from before do not tell these. The account stays the same after a new connection. */
  account?: number
  name?: string
  avatar?: unknown
}

/** Hears where everybody is; `players` is null without a connection. */
type Listener = (players: Player[] | null, self: number | null) => void

type TossNews = Toss & { type: 'thrown'; by: number }

const isToss = (message: { type: string }): message is TossNews =>
  message.type === 'thrown'

type News = TimeNews & { type: 'time' }

const isTime = (message: { type: string }): message is News =>
  message.type === 'time'

const isChat = (message: { type: string }): message is ChatNews =>
  ['said', 'told', 'unsaid', 'hush'].includes(message.type)

/** Milliseconds between two messages. */
const PAUSE = 100
/** An angle in half a degree or less. */
const fine = (angle: number) => Math.round(wrap(angle) * 128) / 128
const LONGEST_WAIT = 30_000
/** The server tells the time every 20 seconds. Whoever hears nothing for so long is alone. */
const SILENCE = 45_000

/** The server closes with this code when the player has to sign in again. */
const SIGNED_OUT = 4001
/** Why there is no room for the player. The game goes on trying. */
const REASONS: Partial<Record<number, string>> = {
  4000: 'Das Dorf ist gerade voll. Du spielst allein weiter, bis ein Platz frei wird.',
  4002: 'Dein Konto ist schon zu oft im Dorf. Schließe das Spiel in anderen Tabs oder auf anderen Geräten.',
}

/** The server answers, but this connection fails: mostly a proxy that was not set up for it. */
const BLOCKED =
  'Du spielst gerade allein, weil die Verbindung zu den Mitspielern nicht klappt. Wer den Server betreibt: Oft lässt der Reverse-Proxy keine WebSockets durch.'

/** The connection to the village on the server. It comes back on its own. */
export class Connection {
  private readonly listen: Listener
  private readonly signedOut: () => void
  private readonly time?: (news: TimeNews) => void
  private readonly dress?: (all: Dressed[]) => void
  /** Hears what players change in the village, or null when the connection is lost. */
  onMarks?: (news: MarkNews | null) => void
  /** Hears who has kicked which ball. */
  onBalls?: (news: BallNews, self: number | null) => void
  /** Hears what was worked on the fields, and how full harvesters and trailers are. */
  onPlots?: (news: PlotNews) => void
  onLoads?: (news: HaulNews) => void
  /** Hears which player nearby has thrown a snowball. */
  onToss?: (toss: Toss, by: number) => void
  /** Hears how many Taler admins ever gave the player. */
  onGifts?: (gifts: number) => void
  /** Hears the chat. */
  onChat?: (news: ChatNews) => void
  private socket?: WebSocket
  private self: number | null = null
  private sent = { text: '', time: -Infinity }
  private wait = 1000
  /** So many tries in a row have failed. */
  private failed = 0
  private timer?: ReturnType<typeof setTimeout>
  private silence?: ReturnType<typeof setTimeout>
  private closed = false

  /**
   * `signedOut` is called when the player's account is blocked, deleted or needs a new
   * sign-in, `time` when the server tells the time in the village, and `dress` when it
   * tells what everybody is called and looks like.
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

  /**
   * Tells the server where the player is. May be called for every frame; `now`
   * is for the last time before a break, which must not be left out.
   */
  send(position: Position, now = false) {
    const {
      x,
      y,
      side,
      ride,
      gear,
      camp,
      pose,
      jump,
      aboard,
      horses,
      inside,
      freight,
      drives,
    } = position
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    const time = performance.now()
    if (!now && time - this.sent.time < PAUSE) return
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
          pushed: ride.pushed?.map(({ vehicle, x, y, angle }) => ({
            vehicle,
            x: Math.max(0, tenth(x)),
            y: Math.max(0, tenth(y)),
            angle: fine(angle),
          })),
        },
        gear,
        camp,
        pose,
        jump,
        aboard,
        horses,
        inside: inside && { x: tenth(inside.x), y: tenth(inside.y) },
        freight,
        drives,
      })
    if (text === this.sent.text) return
    this.socket.send(text)
    this.sent = { text, time }
  }

  /** Tells the server that the player has changed something in the village. */
  mark(kind: string, sort: number, x: number, y: number) {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    this.socket.send(JSON.stringify({ type: 'mark', kind, sort, x, y }))
  }

  /** Tells the server that the player has kicked a ball. */
  kick(kick: Kick) {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    this.socket.send(JSON.stringify({ type: 'kick', ...kick }))
  }

  /** Tells the server which squares of the fields the player has worked. */
  till(plots: number[]) {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    this.socket.send(JSON.stringify({ type: 'till', plots }))
  }

  /** Tells the server what was put into a vehicle or taken out. Returns whether it hears that. */
  haul(vehicle: number, what: number, by: number): boolean {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN)
      return false
    this.socket.send(JSON.stringify({ type: 'haul', vehicle, what, by }))
    return true
  }

  /** Tells the server that the player has thrown a snowball. */
  toss({ x, y, u, v }: Toss) {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN) return
    this.socket.send(JSON.stringify({ type: 'throw', x, y, u, v }))
  }

  /** Writes to everybody. Returns whether there is a connection. */
  say(circle: Circle, text: string): boolean {
    if (this.self === null || this.socket?.readyState !== WebSocket.OPEN)
      return false
    this.socket.send(
      JSON.stringify({ type: circle === 'all' ? 'say' : 'tell', text }),
    )
    return true
  }

  close() {
    this.closed = true
    clearTimeout(this.timer)
    clearTimeout(this.silence)
    notice(null)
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
    this.listenFor(socket)
    socket.onmessage = ({ data }) => {
      if (socket !== this.socket) return
      this.listenFor(socket)
      this.receive(JSON.parse(data as string))
    }
    // Also called when the connection could not be opened.
    socket.onclose = ({ code }) => {
      if (socket === this.socket) this.lose(code)
    }
  }

  /** A dead connection does not always close: on a phone it often just falls silent. */
  private listenFor(socket: WebSocket) {
    clearTimeout(this.silence)
    this.silence = setTimeout(() => {
      this.lose()
      // After that, because it may take long to close.
      socket.close()
    }, SILENCE)
  }

  private lose(code?: number) {
    const wasIn = this.self !== null
    clearTimeout(this.silence)
    this.socket = undefined
    this.self = null
    this.sent = { text: '', time: -Infinity }
    this.listen(null, null)
    this.onMarks?.(null)
    if (code === SIGNED_OUT) return this.goAway()
    const reason = code && REASONS[code]
    if (reason) notice(reason)
    // The browser does not say if the server refused the player or is away.
    else if (!wasIn) {
      void this.check()
      // Once can be chance.
      if (++this.failed > 1) void this.explain()
    }
    this.timer = setTimeout(() => this.open(), this.wait)
    this.wait = Math.min(LONGEST_WAIT, this.wait * 2)
  }

  private async check() {
    if (await isSignedIn()) return
    if (!this.closed) this.goAway()
  }

  /** Says so when only this connection fails. A server that is away comes back on its own. */
  private async explain() {
    if (!(await fetchServerInfo())) return
    if (!this.closed && this.self === null) notice(BLOCKED)
  }

  private goAway() {
    this.close()
    remindToSignIn()
    this.signedOut()
  }

  private receive(
    message:
      | { type: string; id?: number; players?: Player[]; looks?: Dressed[] }
      | (MarkNews & { type: 'marks' })
      | (BallNews & { type: 'balls' })
      | (PlotNews & { type: 'plots' })
      | (HaulNews & { type: 'loads' })
      | { type: 'gifts'; gifts: number }
      | ChatNews
      | TossNews
      | News,
  ) {
    if (isTime(message)) this.time?.(message)
    else if (isToss(message)) this.onToss?.(message, message.by)
    else if (isChat(message)) this.onChat?.(message)
    else if ('gifts' in message) this.onGifts?.(message.gifts)
    else if ('plots' in message) this.onPlots?.(message)
    else if ('loads' in message) this.onLoads?.(message)
    else if ('balls' in message) this.onBalls?.(message, this.self)
    else if ('marks' in message) this.onMarks?.(message)
    else if (message.type === 'welcome') {
      this.self = message.id!
      this.wait = 1000
      this.failed = 0
      notice(null)
    } else if (message.type === 'players')
      this.listen(message.players!, this.self)
    else if (message.type === 'looks') this.dress?.(message.looks!)
  }
}
