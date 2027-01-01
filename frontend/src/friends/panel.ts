import { lookFrom, readAvatar } from '../avatar/avatar'
import { type Look, person, shorter, TALL } from '../map/art'
import { M } from '../map/map'
import { lookOf, type Present } from '../online/others'
import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { news } from '../phone/news'
import type { KindName } from '../vehicles/kinds'
import { Arrivals } from './arrivals'
import { driving, Friends, type Row } from './friends'

/** What the list needs to know about the village. */
interface Guide {
  /** Everybody else who is there now. */
  present(): Present[]
  /** Where the player is. */
  man(): { x: number; y: number }
  /** The name of a place or street. */
  where(x: number, y: number): string
  /** What kind of vehicle has this number. */
  kind(vehicle: number): KindName | undefined
  /** Leads the player to somebody, also while they move on. */
  lead(to: Present): void
  /** Puts the player next to somebody at once. */
  join(to: Present): void
}

export interface FriendsPanel {
  /** Is this account a friend? */
  has(account: number | undefined): boolean
  /** Who in the village reads what the player writes to friends, and who has not added the player. */
  circle(): { here: string[]; waiting: string[] }
  /** Asks the server for the list again. */
  load(): Promise<void>
  /** What leads to somebody, if they are a friend and in the village. */
  lead(account: number): (() => void) | undefined
  /** Is there a connection to the others? */
  online(connected: boolean): void
  remove(): void
}

/** How often the open list is brought up to date, in milliseconds. */
const PAUSE = 1000
/** The size of a face, in the pixels of the figures. */
const FACE = 30

/** The head and shoulders of somebody. */
function face(look: Look): HTMLCanvasElement {
  const canvas = document.createElement('canvas'),
    figure = person(look, 0, 0),
    c = canvas.getContext('2d')!
  canvas.width = canvas.height = FACE
  canvas.setAttribute('aria-hidden', 'true')
  c.fillStyle = '#8fd0ee'
  c.fillRect(0, 0, FACE, FACE)
  // The feet of all figures are at the lower edge, whatever they wear on the head.
  c.drawImage(
    figure,
    (FACE - figure.width) / 2,
    2 * TALL + 2 - figure.height - 2 * shorter(look),
  )
  return canvas
}

const make = <K extends keyof HTMLElementTagNameMap>(
  name: K,
  className = '',
  text = '',
) => {
  const it = document.createElement(name)
  it.className = className
  it.textContent = text
  return it
}

const button = (text: string, label: string, run: () => void, icon = '') => {
  const b = make('button', '', text)
  b.type = 'button'
  if (icon) b.dataset.icon = icon
  b.setAttribute('aria-label', label)
  b.onclick = run
  return b
}

/** The friends of the player, as the app "Kontakte" on the phone. `write` opens the chat with them. */
export function createFriends(guide: Guide, write: () => void): FriendsPanel {
  const friends = new Friends(),
    panel = make('div', 'friends phone-page'),
    none = make('p'),
    list = make('ul', 'todo-list'),
    title = make('h3', '', 'Auch gerade im Dorf'),
    others = make('ul', 'todo-list'),
    state = make('p')
  state.setAttribute('role', 'status')
  panel.append(state, none, list, title, others)
  let connected = false,
    timer: ReturnType<typeof setInterval> | undefined,
    /** Whose name was tapped. */
    chosen: number | null = null,
    /** Puts the phone with the list away. */
    leave = () => {},
    /** What the rows on the page were made from. */
    drawn = '',
    order: number[] = [],
    notes = new Map<number, HTMLElement>()

  /** Where somebody is, such as "350 m · fährt Traktor". */
  const about = ({ here }: Row) => {
    if (!here) return 'nicht im Dorf'
    const { x, y, ride, driver } = here,
      man = guide.man(),
      metres = Math.round(Math.hypot(x - man.x, y - man.y) / M / 10) * 10,
      kind = ride && guide.kind(ride.vehicle),
      doing = driver
        ? `fährt bei ${driver} mit`
        : kind
          ? driving(kind)
          : guide.where(x, y)
    return `${metres} m${doing && ` · ${doing}`}`
  }

  const change = async (what: Promise<void>, done: string) => {
    state.textContent = ''
    state.textContent = await what.then(
      () => done,
      (error: Error) => error.message,
    )
    fill()
  }

  const build = (row: Row) => {
    const { account, name, friend, here, avatar } = row,
      it = make('li'),
      words = make('div'),
      built = readAvatar(avatar),
      far = make('span')
    notes.set(account, far)
    if (friend) {
      const b = button(name, `${name}, mehr`, () => {
        chosen = chosen === account ? null : account
        fill()
      })
      b.className = 'friends-name'
      b.setAttribute('aria-expanded', String(chosen === account))
      words.append(b, far)
    } else words.append(make('b', '', name), far)
    it.append(
      face(here ? here.look : built ? lookFrom(built) : lookOf(account)),
      words,
    )
    if (!friend) {
      const b = button(
        'Dazu',
        `${name} zu deinen Kontakten`,
        () => {
          b.disabled = true
          void change(
            friends.add(account),
            `${name} ist jetzt in deinen Kontakten.`,
          )
            // If it did not work, it can be tried again.
            .finally(() => (b.disabled = false))
        },
        'plus',
      )
      b.className = 'friends-add'
      it.append(b)
    } else if (chosen === account)
      it.append(
        button(
          'Entfernen',
          `${name} aus den Kontakten nehmen`,
          () => {
            chosen = null
            void change(
              friends.remove(account),
              `${name} ist nicht mehr in deinen Kontakten.`,
            )
          },
          'trash',
        ),
      )
    else if (here) {
      const go = (how: (to: Present) => void) => () => {
          // They have moved on since the row was made.
          const now = guide.present().find((one) => one.account === account)
          if (!now) return fill()
          leave()
          how(now)
        },
        ways = make('div', 'friends-ways')
      ways.append(
        button('Hinführen', `Zu ${name} hinführen`, go(guide.lead), 'pin'),
        button(
          'Teleportieren',
          `Zu ${name} teleportieren`,
          go(guide.join),
          'star',
        ),
      )
      it.append(ways)
    }
    return it
  }

  /** Changes rows only if they mean something else, so that none goes away under a finger. */
  const fill = () => {
    if (!timer) return
    const rows = friends.rows(guide.present(), guide.man()),
      ids = rows.map(({ account }) => account),
      same =
        ids.length === order.length && ids.every((id) => order.includes(id))
    // Whoever only comes nearer does not change places while the player reads.
    if (same)
      rows.sort((a, b) => order.indexOf(a.account) - order.indexOf(b.account))
    const now = JSON.stringify([
      chosen,
      rows.map(({ account, name, friend, here, avatar }) => [
        account,
        name,
        friend,
        here ? here.look : avatar,
        !!here,
      ]),
    ])
    if (now !== drawn) {
      const sorted = friends.rows(guide.present(), guide.man())
      drawn = now
      order = sorted.map(({ account }) => account)
      notes = new Map()
      const focused = document.activeElement?.getAttribute('aria-label')
      list.replaceChildren(...sorted.filter((r) => r.friend).map(build))
      others.replaceChildren(...sorted.filter((r) => !r.friend).map(build))
      // Whoever uses the keys stays where they were.
      if (focused)
        [...panel.querySelectorAll('button')]
          .find((b) => b.getAttribute('aria-label') === focused)
          ?.focus()
    }
    for (const row of rows) {
      const far = notes.get(row.account)!,
        text = about(row)
      if (far.textContent !== text) far.textContent = text
    }
    const alone = !others.childElementCount
    title.hidden = alone
    none.hidden = !!list.childElementCount && connected
    none.textContent = !connected
      ? 'Gerade keine Verbindung zu den anderen.'
      : alone
        ? 'Du hast noch keine Kontakte, und außer dir ist gerade niemand im Dorf. Schau später noch einmal nach.'
        : 'Du hast noch keine Kontakte. Tippe auf „Dazu“, dann findest du die anderen hier und auf der Karte wieder.'
  }

  /** Since the connection was made. */
  let loaded = false
  const load = () =>
    friends.load().then(
      () => {
        loaded = true
        fill()
      },
      (error: Error) => {
        state.textContent = error.message
      },
    )

  const show = () => {
    chosen = null
    news.see('friend:')
    state.textContent = ''
    drawn = ''
    order = []
    leave = onPhone('Kontakte', panel, () => {
      clearInterval(timer)
      timer = undefined
    })
    timer = setInterval(fill, PAUSE)
    fill()
    void load()
  }

  const removeApp = addApp({
    id: 'friends',
    order: 3.5,
    label: () => 'Kontakte',
    icon: () => 'M2 3h3v3H2zM1 7h5v4H1zM8 1h3v3H8zM7 5h5v4H7z',
    colour: '#8a5bb0',
    run: show,
  })

  const lead = (account: number) => {
    const find = () => guide.present().find((one) => one.account === account)
    if (!friends.has(account) || !find()) return undefined
    return () => {
      const now = find()
      if (now) guide.lead(now)
    }
  }

  const arrivals = new Arrivals()
  /** Tells which friends have come. */
  const watch = () => {
    if (!connected || !loaded) return
    const here = guide.present().filter(({ account }) => friends.has(account)),
      came = arrivals.update(
        performance.now() / 1000,
        here.map(({ account }) => account),
      )
    for (const { account, name } of here)
      if (came.includes(account))
        news.add({
          id: `friend:${account}:`,
          topic: 'friends',
          title: name,
          text: 'ist gerade ins Dorf gekommen.',
          acts: [
            {
              icon: 'pin',
              label: 'Hinführen',
              run: () => lead(account)?.(),
            },
            { icon: 'chat', label: 'Schreiben', run: write },
          ],
          open: show,
        })
  }
  const watcher = setInterval(watch, PAUSE)

  return {
    lead,
    has: (account) => friends.has(account),
    circle: () => friends.circle(guide.present()),
    load,
    online(now) {
      if (now === connected) return
      connected = now
      loaded = false
      arrivals.reset()
      if (now) void load()
      fill()
    },
    remove() {
      leave()
      clearInterval(timer)
      clearInterval(watcher)
      removeApp()
    },
  }
}
