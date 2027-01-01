import { notForGame, showKey } from '../map/action-keys'
import { setTankKeys, tankKeys } from '../controls'
import {
  drivingAid,
  setDrivingAid,
  setTouchWheel,
  touchWheel,
} from '../vehicles/handling'
import { session } from '../account/account'
import { type App, addApp, allApps } from './apps'
import { appOf, createBanner, topicFace, wordsOf } from './banner'
import { icon, onPhone, onScreen, putAway, setUp, tick } from './case'
import { type Display, DISPLAYS, hiddenDisplays, setDisplay } from './displays'
import {
  keepOldChoice,
  MODES,
  type Mode,
  modeOf,
  news,
  setMode,
  type Topic,
  TOPICS,
} from './news'
import { renewPush } from './push'
import { pushPart } from './push-panel'
import { type Choice, choices, choose, chosen, MOST } from './quick'

/** What the phone needs to know about the village. */
export interface Village {
  /** Where the player is, for the first screen. */
  place(): string
  time(): string
  /** The height, the season and who is online. */
  about(): string
  /** Where the map data comes from, as HTML. */
  credit: string
}

const PHONE = 'M2 0h8v12H2zM4 1v1h4V1zM3 3v6h6V3zM5 10v1h2v-1z'

/** Hides on the page what the player does not want to see. */
function apply(hidden: Set<Display>) {
  for (const name of Object.keys(DISPLAYS) as Display[])
    document.documentElement.classList.toggle(`no-${name}`, hidden.has(name))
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

/** A yellow sign with a number, which hides when there is nothing. */
const badge = (parent: Element, n: number) => {
  let it = parent.querySelector('b')
  if (!it) parent.append((it = make('b', 'badge')))
  it.textContent = n > 99 ? '99+' : `${n}`
  it.hidden = !n
}

/** The picture of an app, or of a thing from the bag. */
const face = ({ app, thing }: Pick<Choice, 'app' | 'thing'>) => {
  const it = make('span', 'app-face')
  if (thing) it.append(thing.picture())
  else {
    it.innerHTML = icon(app!.icon())
    it.style.background = app!.colour
  }
  return it
}

/** A row with an icon, a name and a switch. */
const toggle = (
  icon: string,
  label: string,
  on: boolean,
  change: (on: boolean) => boolean,
) => {
  const b = make('button')
  b.type = 'button'
  b.setAttribute('role', 'switch')
  b.setAttribute('aria-checked', String(on))
  if (icon) b.dataset.icon = icon
  b.append(make('span', '', label))
  b.onclick = () => {
    const next = b.getAttribute('aria-checked') !== 'true'
    if (change(next)) b.setAttribute('aria-checked', String(next))
  }
  return b
}

/**
 * The phone of the player: it holds everything that is not needed all the time. Puts its
 * button into `side`, above the one of the bag, and the quick buttons below that.
 */
export function createPhone(side: Element, village: Village): () => void {
  const button = make('button', 'phone-open'),
    quick = make('div', 'quick')
  button.type = 'button'
  showKey(button, 'P')
  button.innerHTML = `<span>Handy</span>${icon(PHONE)}`
  side.prepend(button)
  side.querySelector('.play-open')!.after(quick)

  /** The app that was started last, and what it put on the screen. */
  let running: { app: App; screen: object | undefined } | undefined
  /** The faces of the apps, as long as all of them are on the screen. */
  let faces = new Map<string, () => void>()
  const start = (app: App) => {
    app.run()
    running = { app, screen: onScreen() }
    faces.get(app.id)?.()
    refresh()
  }
  /** The key of an app opens it, or puts the phone away if it shows that app. */
  const press = (app: App) => {
    const screen = onScreen()
    if (screen && running?.app === app && running.screen === screen)
      return putAway()
    start(app)
    // Otherwise nothing would tell what the key has changed.
    if (app.stays && !faces.size) tell(app.label())
  }
  let read: ReturnType<typeof setTimeout>
  const tell = (text: string) => {
    const name = button.querySelector('span')!
    name.textContent = text
    clearTimeout(read)
    read = setTimeout(() => (name.textContent = 'Handy'), 2000)
  }

  const open = () => {
    const wall = make('div', 'phone-wall'),
      place = make('p', 'phone-clock'),
      grid = make('div', 'phone-apps'),
      shows = new Map<string, () => void>()
    place.append(make('time', '', village.time()), village.place())
    grid.append(
      ...allApps().map((app) => {
        const b = make('button', 'phone-app')
        b.type = 'button'
        b.dataset.app = app.id
        if (app.key) showKey(b, app.key)
        const show = () => {
          const it = face({ app })
          badge(it, app.count?.() ?? 0)
          b.replaceChildren(it, make('span', '', app.label()))
        }
        b.onclick = () => {
          if (!app.stays) putAway()
          start(app)
        }
        show()
        shows.set(app.id, show)
        return b
      }),
    )
    wall.append(place)
    if (news.list.length) {
      const way = make('button', 'news-way'),
        n = news.unseen
      way.type = 'button'
      way.dataset.icon = 'bell'
      way.textContent = n
        ? `${n} neue Mitteilung${n > 1 ? 'en' : ''}`
        : 'Mitteilungen'
      way.onclick = readNews
      wall.append(way)
    }
    wall.append(grid)
    onPhone('Handy', wall, () => (faces = new Map()), true)
    faces = shows
  }

  /** All notifications, those that the player has not seen yet at the top. */
  const readNews = () => {
    const box = make('div', 'phone-page news-page')
    let leave = () => {}
    for (const [title, seen] of [
      ['Neu', false],
      ['Früher', true],
    ] as const) {
      const some = news.list.filter((one) => one.seen === seen)
      if (!some.length) continue
      const list = make('ul', 'news-list')
      list.append(
        ...some.map((entry) => {
          const row = make('li'),
            b = make('button')
          b.type = 'button'
          b.append(
            topicFace(entry.topic),
            wordsOf(entry),
            make('time', '', entry.time),
          )
          b.disabled = !entry.open
          b.onclick = () => {
            leave()
            entry.open!()
          }
          row.append(b)
          return row
        }),
      )
      box.append(make('h3', '', title), list)
    }
    leave = onPhone('Mitteilungen', box)
    news.see()
    refresh()
  }

  /** For each topic how it makes itself known. */
  const topicRows = () =>
    (Object.keys(TOPICS) as Topic[]).filter(appOf).map((topic) => {
      const row = make('div', 'news-topic'),
        modes = make('div', 'news-modes'),
        { label } = TOPICS[topic]
      row.setAttribute('role', 'group')
      row.setAttribute('aria-label', `Mitteilungen: ${label}`)
      const buttons = (Object.keys(MODES) as Mode[]).map((mode) => {
        const b = make('button', '', MODES[mode][1])
        b.type = 'button'
        b.dataset.icon = MODES[mode][0]
        b.setAttribute('aria-pressed', String(modeOf(topic) === mode))
        b.onclick = () => {
          setMode(topic, mode)
          for (const one of buttons)
            one.setAttribute('aria-pressed', String(one === b))
        }
        return b
      })
      modes.append(...buttons)
      row.append(topicFace(topic), make('span', '', label), modes)
      return row
    })

  const settings = () => {
    const box = make('div', 'phone-page'),
      shows = make('div', 'switches'),
      quicks = make('div', 'switches'),
      hint = make('p'),
      about = make('p', 'phone-about', village.about()),
      credit = make('p', 'phone-about')
    credit.innerHTML = village.credit
    hint.setAttribute('role', 'status')
    const tell = () =>
      (hint.textContent = `Unter der Tasche ist Platz für ${MOST}. Gewählt: ${chosen().length}`)
    tell()
    quicks.append(
      ...choices().map((choice) => {
        const row = toggle(
          '',
          choice.label,
          chosen().includes(choice.id),
          (shown) => {
            const room = choose(choice.id, shown)
            if (room) tell()
            else
              hint.textContent = `Mehr als ${MOST} passen nicht. Schalte zuerst einen anderen aus.`
            refresh()
            return room
          },
        )
        row.prepend(face(choice))
        return row
      }),
    )
    const hidden = hiddenDisplays()
    shows.append(
      ...(Object.keys(DISPLAYS) as Display[]).map((name) =>
        toggle(
          DISPLAYS[name][0],
          DISPLAYS[name][1],
          !hidden.has(name),
          (shown) => {
            apply(setDisplay(name, shown))
            return true
          },
        ),
      ),
    )
    // Large screens have room for all displays.
    const head = make('h3', 'switches-small', 'Anzeigen')
    shows.classList.add('switches-small')
    // Without a keyboard there is nothing to choose.
    if (!matchMedia('(pointer: coarse)').matches) {
      const keys = make('div', 'switches')
      keys.append(
        toggle('wheel', 'Panzersteuerung in Fahrzeugen', tankKeys(), (on) => {
          setTankKeys(on)
          return true
        }),
      )
      box.append(
        make('h3', '', 'Tastatur'),
        make('p', '', 'W und S fahren vor und zurück, A und D lenken.'),
        keys,
      )
    }
    const driving = make('div', 'switches')
    driving.append(
      toggle(
        'car',
        'Fahrhilfe: Straße führt, sanft lenken',
        drivingAid(),
        (on) => {
          setDrivingAid(on)
          return true
        },
      ),
    )
    if (matchMedia('(pointer: coarse)').matches)
      driving.append(
        toggle(
          'wheel',
          'Joystick lenkt wie ein Lenkrad',
          touchWheel(),
          (on) => {
            setTouchWheel(on)
            return true
          },
        ),
      )
    box.append(make('h3', '', 'Fahren'), driving)
    box.append(
      make('h3', '', 'Schnellknöpfe'),
      hint,
      quicks,
      make('h3', '', 'Mitteilungen'),
      ...topicRows(),
      ...(session.account
        ? [make('h3', '', 'Wenn das Spiel zu ist'), pushPart()]
        : []),
      head,
      shows,
      about,
      credit,
    )
    onPhone('Optionen', box)
  }

  let drawn = ''
  /** Shows what is new. A button stays the same as long as it means the same. */
  const refresh = () => {
    tick()
    badge(button, news.unseen)
    button.setAttribute(
      'aria-label',
      news.unseen ? `Handy, neue Mitteilungen: ${news.unseen}` : 'Handy',
    )
    const all = choices(),
      shown = chosen().flatMap((id) => all.find((c) => c.id === id) ?? []),
      now = JSON.stringify(shown.map(({ id, label }) => [id, label]))
    if (now !== drawn) {
      drawn = now
      quick.replaceChildren(
        ...shown.map((choice, n) => {
          const b = make('button', 'quick-open')
          b.type = 'button'
          b.dataset.quick = choice.id
          b.title = choice.label
          showKey(b, `${n + 1}`)
          b.append(face(choice), make('span', '', choice.label))
          b.onclick = () => {
            if (choice.thing) {
              choice.thing.run()
              refresh()
            } else start(choice.app!)
          }
          return b
        }),
      )
    }
    // The texts on small screens leave room for them.
    document.documentElement.style.setProperty('--quick', `${shown.length}`)
    shown.forEach(({ app, thing }, i) => {
      const b = quick.children[i]
      if (thing) b.setAttribute('aria-pressed', String(thing.on()))
      const n = app?.count?.() ?? 0
      if (app?.count) badge(b, n)
      b.setAttribute(
        'aria-label',
        `${(app?.label() ?? thing!.label) + (n ? `, ${n}` : '')}`,
      )
    })
  }

  const onKey = (event: KeyboardEvent) => {
    if (notForGame(event)) return
    const key = event.key.toLowerCase(),
      app =
        key.length === 1 &&
        allApps().find((one) => one.key?.toLowerCase() === key)
    if (app) {
      // Or the letter would be written into the field that the app begins with.
      event.preventDefault()
      press(app)
    } else if (key === 'p') {
      if (onScreen()) putAway()
      else open()
    }
    // The quick buttons have numbers.
    else if (/^[1-9]$/.test(key))
      (quick.children[+key - 1] as HTMLElement | undefined)?.click()
    // The bag opens in the same place.
    else if (['escape', 'q', 'i'].includes(key)) putAway()
  }
  button.onclick = () => {
    // Otherwise the space bar would press it again later.
    button.blur()
    open()
  }
  addEventListener('keydown', onKey)
  setUp(open, village.time)
  keepOldChoice()
  void renewPush()
  news.clock = village.time
  const removeBanner = createBanner(side, button)
  const removeApp = addApp({
      id: 'options',
      order: 8,
      label: () => 'Optionen',
      icon: () =>
        'M5 0h2v2h2V1h2v2h-1v2h2v2h-2v2h1v2H9v-1H7v2H5v-2H3v1H1V9h1V7H0V5h2V3H1V1h2v1h2zM5 4v1H4v2h1v1h2V7h1V5H7V4z',
      colour: '#6c727e',
      run: settings,
    }),
    timer = setInterval(refresh, 500)
  apply(hiddenDisplays())
  refresh()
  return () => {
    clearInterval(timer)
    clearTimeout(read)
    removeEventListener('keydown', onKey)
    putAway()
    removeApp()
    removeBanner()
    news.withdraw()
    button.remove()
    quick.remove()
  }
}
