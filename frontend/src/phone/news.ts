import { recall, remember } from '../storage'

/** What a player can be told about, by the name under which the browser keeps the choice. */
export const TOPICS = {
  friends: { label: 'Freunde', app: 'friends', usual: 'show' },
  chat: { label: 'Chat', app: 'chat', usual: 'show' },
  calls: { label: 'Rufen', app: 'calls', usual: 'show' },
  weather: { label: 'Wetter', app: 'weather', usual: 'show' },
  todo: { label: 'Aufgaben', app: 'todo', usual: 'count' },
  feasts: {
    label: 'Feste',
    app: 'map',
    usual: 'show',
    icon: 'M1 1h10v2H10v3H8V3H7v4H5V3H4v3H2V3H1zM5 9h2v2H5z',
    colour: '#c8322c',
  },
  // Only players with an account get any, and only they have contacts.
  coins: {
    label: 'Taler',
    app: 'friends',
    usual: 'show',
    icon: 'M4 1h4v1h2v2h1v4h-1v2H8v1H4v-1H2V8H1V4h1V2h2zM5 3v6h2V3z',
    colour: '#b87414',
  },
} as const satisfies Record<
  string,
  {
    label: string
    /** The topic is only there while the phone has this app, and has its icon. */
    app: string
    usual: Mode
    icon?: string
    colour?: string
  }
>
export type Topic = keyof typeof TOPICS

/** How a topic makes itself known: over the map, only as a number, or not at all. */
export const MODES = {
  show: ['eye', 'Zeigen'],
  count: ['bell', 'Zahl'],
  off: ['mute', 'Aus'],
} as const
export type Mode = keyof typeof MODES

/** A button of a notification. */
export interface Act {
  icon: string
  label: string
  run: () => void
}

export interface Item {
  /** Parts from the general to the special, with a colon after each, such as `chat:all:12:`. */
  id: string
  topic: Topic
  /** Without one it is the name of the topic. */
  title?: string
  text: string
  /** What can be done about it at once, two at most. */
  acts?: readonly Act[]
  /** What a tap on it opens. */
  open?: () => void
}

/** A notification in the list. */
export interface Entry extends Item {
  time: string
  seen: boolean
}

/** So many are kept, only as long as the game is open. */
const MOST = 30
const KEY = 'news'

const kept = (): Record<string, unknown> => {
  try {
    const it: unknown = JSON.parse(recall(KEY) ?? '{}')
    return it && typeof it === 'object' ? { ...it } : {}
  } catch {
    return {}
  }
}

export const modeOf = (topic: Topic): Mode => {
  const mode = kept()[topic]
  return typeof mode === 'string' && Object.hasOwn(MODES, mode)
    ? (mode as Mode)
    : TOPICS[topic].usual
}

export const setMode = (topic: Topic, mode: Mode) =>
  void remember(KEY, JSON.stringify({ ...kept(), [topic]: mode }))

/** Whoever had switched off that new messages appear keeps it so. */
export function keepOldChoice() {
  if (recall(KEY) || !recall('hidden')?.split(',').includes('chat')) return
  for (const topic of ['chat', 'friends'] as const) setMode(topic, 'count')
}

/** What the phone has told the player, the newest first. */
export class News {
  list: readonly Entry[] = []
  /** What the village's clock says. */
  clock = () => ''
  /** Shows something over the map. */
  onShow?: (entry: Entry) => void
  onChange?: () => void

  /** Tells the player something. It takes the place of what has the same id. */
  add(item: Item) {
    const mode = modeOf(item.topic)
    if (mode === 'off') return
    const entry: Entry = { ...item, time: this.clock(), seen: false }
    this.change(
      [entry, ...this.list.filter(({ id }) => id !== item.id)].slice(0, MOST),
    )
    if (mode === 'show') this.onShow?.(entry)
  }

  get unseen(): number {
    return this.list.filter(({ seen }) => !seen).length
  }

  /** The player knows all whose id begins like this. */
  see(start = '') {
    if (this.list.some((one) => !one.seen && one.id.startsWith(start)))
      this.change(
        this.list.map((one) =>
          one.id.startsWith(start) ? { ...one, seen: true } : one,
        ),
      )
  }

  /** Takes away all whose id begins like this, because it no longer holds. */
  withdraw(start = '') {
    if (this.list.some(({ id }) => id.startsWith(start)))
      this.change(this.list.filter(({ id }) => !id.startsWith(start)))
  }

  private change(list: readonly Entry[]) {
    this.list = list
    this.onChange?.()
  }
}

export const news = new News()
