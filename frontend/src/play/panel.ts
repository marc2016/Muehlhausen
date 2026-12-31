import { stores } from '../camp/camping'
import { foodIcon, supplyIcon } from '../camp/food'
import type { Album } from '../gear/album'
import { flowerIcon } from '../flowers/bouquet'
import { canBind, FLOWERS, loose, missing } from '../flowers/flowers'
import type { Catch } from '../gear/catches'
import type { Held } from '../gear/held'
import {
  albumButtons,
  catchRows,
  copy,
  deviceButtons,
  holdButton,
  showAlbum,
} from '../gear/panel'
import type { Canvas } from '../map/art'
import { addApp } from '../phone/apps'
import type { FlowerName } from '../map/plants'
import { COIN } from './goods'
import type { Game } from './game'
import { type Food, FOODS, SNACKS } from './pantry'
import { rocketsOf } from './rockets'
import { TREASURES, unearthed } from '../marks/treasures'
import { EACH } from './spots'
import { FINDS, picture, type Thing } from './things'

/** What the bag shows. */
export interface Contents {
  carried: { gift: Thing; receiver: string; street: string } | null
  /** How many of each kind were found. */
  finds: number[]
  /** The Taler the player has. */
  coins: number
  errands: number
  /** The name of who is signed in. */
  player: string | null
  /** What is in hand. */
  device: Held | null
  /** What the shop sells only now. */
  season: string
  catches: Partial<Record<Catch, number>>
  album: Album
  /** For what lies in the pantry. */
  game: Game
}

interface Actions {
  contents(): Contents
  giveBack(): void
  account(): void
  /** Shows the tents. */
  camp(): void
  /** Binds a bouquet and takes it in hand. */
  bind(): void
  /** Lets the player change their figure. */
  avatar(): void
  /** Takes something in hand, or nothing. */
  take(held: Held | null): void
  /** Opens a present. */
  unwrap(): void
  /** Loads the game with this old code and returns what to tell the player. */
  open(code: string): Promise<string>
}

/** The bag, the way to go, questions and messages. They lie above the map. */
export interface Panel {
  /** Points the way: `angle` is in radians, 0 is to the right. */
  way(text: string, metres: number, angle: number): void
  ask(who: string, text: string, answer: (yes: boolean) => void): void
  /** Answers the question, if there is one. */
  reply(yes: boolean): void
  /** Takes the question away without an answer. */
  unask(): void
  say(text: string, thing?: Thing | Canvas): void
  /** Shows the bag anew if it is open. */
  refresh(): void
  remove(): void
}

const icon = (thing: Thing) => copy(picture(thing), 1.5)

export function createPanel(actions: Actions): Panel {
  const root = document.createElement('div')
  root.className = 'play'
  root.innerHTML = `
    <div class="play-side">
      <button type="button" class="play-open" aria-expanded="false" aria-label="Tasche" aria-keyshortcuts="Q I" data-key="Q">
        <span>Tasche</span>
        <svg viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="M4 1h4v1h1v2h2v7H1V4h2V2h1zM4 2v2h4V2zM4 6v1h4V6z"/></svg>
      </button>
      <div class="play-way" hidden>
        <span class="play-arrow" aria-hidden="true"></span>
        <span><span class="play-goal"></span><br><span class="play-far"></span></span>
      </div>
    </div>
    <div class="play-ask" role="dialog" aria-labelledby="play-who" hidden>
      <strong id="play-who"></strong>
      <p></p>
      <div class="play-answers">
        <button type="button" class="play-yes" data-key="Enter" data-icon="check">Mache ich</button>
        <button type="button" class="play-no" data-key="Esc" data-icon="cross">Nicht jetzt</button>
      </div>
    </div>
    <div class="play-say" role="status" hidden></div>
    <div class="play-bag" tabindex="-1" role="dialog" aria-label="Tasche" hidden>
      <div class="play-carried"></div>
      <p class="play-coins"></p>
      <strong>Geräte</strong>
      <div class="play-devices"></div>
      <strong>Essen und Mitgebrachtes</strong>
      <p class="play-empty"></p>
      <div class="play-devices play-items"></div>
      <strong>Zelten</strong>
      <p class="play-wood"></p>
      <button type="button" class="play-camp" data-icon="tent">Zelt auswählen</button>
      <details>
        <summary class="play-pantry"></summary>
        <ul class="play-foods"></ul>
      </details>
      <strong>Blumen</strong>
      <p class="play-picked"></p>
      <ul class="play-flowers"></ul>
      <button type="button" class="play-bind" data-icon="flower">Strauß binden</button>
      <strong>Fundstücke</strong>
      <ul class="play-finds"></ul>
      <details>
        <summary class="play-dug"></summary>
        <ul class="play-treasures"></ul>
      </details>
      <details>
        <summary class="play-caught"></summary>
        <ul class="play-catches"></ul>
      </details>
      <details>
        <summary class="play-photos"></summary>
        <p></p>
        <div class="play-album"></div>
      </details>
      <p class="play-errands"></p>
      <button type="button" class="play-avatar" data-icon="shirt">Figur ändern</button>
      <strong>Spielstand</strong>
      <p class="play-player"></p>
      <button type="button" class="play-account" data-icon="person">Konto</button>
      <details class="play-old">
        <summary>Spielstand mit altem Code laden</summary>
        <form>
          <p>Er ersetzt deinen jetzigen Spielstand.</p>
          <label>Geheimer Code
            <input name="code" autocomplete="off" spellcheck="false" maxlength="24" required>
          </label>
          <button data-icon="load">Laden</button>
          <p role="status"></p>
        </form>
      </details>
      <button type="button" class="play-close" data-key="Esc" data-icon="cross">Schließen</button>
    </div>`
  const get = <T extends HTMLElement>(selector: string) =>
      root.querySelector<T>(selector)!,
    bag = get('.play-bag'),
    toggle = get('.play-open'),
    way = get('.play-way'),
    arrow = get('.play-arrow'),
    question = get('.play-ask'),
    message = get('.play-say'),
    form = get<HTMLFormElement>('form'),
    field = get<HTMLInputElement>('input')
  let answer: ((yes: boolean) => void) | undefined
  let silence: ReturnType<typeof setTimeout> | undefined

  const fill = () => {
    const {
        carried,
        finds,
        coins,
        errands,
        player,
        device,
        season,
        catches,
        album,
        game,
      } = actions.contents(),
      hands = get('.play-carried')
    hands.replaceChildren()
    if (carried) {
      const text = document.createElement('span'),
        back = document.createElement('button')
      text.textContent = `${carried.gift.name} für ${carried.receiver}, ${carried.street}`
      back.type = 'button'
      back.dataset.icon = 'undo'
      back.textContent = 'Zurückgeben'
      back.onclick = () => {
        actions.giveBack()
        fill()
      }
      hands.append(icon(carried.gift), text, back)
    } else hands.textContent = 'Du trägst gerade nichts für andere.'
    get('.play-finds').replaceChildren(
      ...FINDS.map((thing, kind) => {
        const row = document.createElement('li'),
          text = document.createElement('span')
        row.classList.toggle('play-unknown', !finds[kind])
        text.textContent = finds[kind]
          ? `${thing.name} ${finds[kind]}/${EACH}`
          : '???'
        row.append(icon(thing), text)
        return row
      }),
    )
    const take = (chosen: Held | null) => {
      actions.take(chosen)
      show(false)
    }
    get('.play-devices').replaceChildren(
      ...deviceButtons(device, take, rocketsOf(game), game.bouquet),
    )
    const picked = Object.entries(game.flowers ?? {}).filter(([, n]) => n),
      few = missing(game)
    get('.play-picked').textContent = loose(game)
      ? few
        ? `Für einen Strauß ${few === 1 ? 'fehlt noch 1 Blume' : `fehlen noch ${few} Blumen`}.`
        : 'Daraus wird ein schöner Strauß.'
      : 'Geh draußen zu einer Blume und pflück sie.'
    get('.play-flowers').replaceChildren(
      ...picked.map(([name, count]) => {
        const row = document.createElement('li'),
          text = document.createElement('span')
        text.textContent = `${FLOWERS[name as FlowerName]} ${count}`
        row.append(copy(flowerIcon(name as FlowerName), 1.5), text)
        return row
      }),
    )
    get('.play-bind').hidden = !canBind(game)
    const { presents = 0, pumpkins = 0 } = game.supplies ?? {},
      items = (Object.keys(SNACKS) as Food[])
        .filter((food) => game.pantry?.[food])
        .map((food) =>
          holdButton(
            food,
            device,
            foodIcon(food),
            `${SNACKS[food]} ${game.pantry![food]}`,
            take,
          ),
        )
    if (pumpkins)
      items.push(
        holdButton(
          'pumpkins',
          device,
          supplyIcon('pumpkins'),
          `Kürbis ${pumpkins}`,
          take,
        ),
      )
    if (presents) {
      const open = document.createElement('button')
      open.type = 'button'
      open.append(
        copy(supplyIcon('presents'), 1),
        `Geschenk ${presents} auspacken`,
      )
      open.onclick = actions.unwrap
      items.push(open)
    }
    get('.play-items').replaceChildren(...items)
    get('.play-empty').textContent = items.length
      ? 'Antippen und in die Hand nehmen.'
      : 'Noch nichts da. Im Dorfladen gibt es Essen für unterwegs.'
    const { foods, wood } = stores(game)
    get('.play-wood').textContent =
      `Feuerholz: ${wood}. Würmer: ${game.worms ?? 0}`
    get('.play-pantry').textContent = `Vorrat: ${foods.length} Lebensmittel`
    get('.play-foods').replaceChildren(
      ...foods.map((food) => {
        const row = document.createElement('li'),
          text = document.createElement('span')
        text.textContent = `${FOODS[food]} ${game.pantry![food]}`
        row.append(copy(foodIcon(food), 1), text)
        return row
      }),
    )
    const dug = unearthed(game)
    get('.play-dug').textContent =
      `Schätze: ${dug.reduce((a, b) => a + b, 0)} ausgegraben`
    get('.play-treasures').replaceChildren(
      ...TREASURES.map((thing, kind) => {
        const row = document.createElement('li'),
          text = document.createElement('span')
        row.classList.toggle('play-unknown', !dug[kind])
        text.textContent = dug[kind] ? `${thing.name} ${dug[kind]}` : '???'
        row.append(icon(thing), text)
        return row
      }),
    )
    const rows = catchRows(catches),
      { photos } = album
    get('.play-caught').textContent =
      `Gefangen: ${Object.keys(catches).length} von ${rows.length} Arten`
    get('.play-catches').replaceChildren(...rows)
    get('.play-photos').textContent = `Fotoalbum: ${photos.length}`
    get('.play-photos + p').textContent = photos.length
      ? 'Die Fotos liegen nur in diesem Browser.'
      : 'Noch leer. Nimm den Fotoapparat in die Hand.'
    get('.play-album').replaceChildren(...albumButtons(album, fill))
    get('.play-coins').replaceChildren(
      icon(COIN),
      `${coins} Taler. Im Dorfladen in der Bruchstraße gibt es gerade: ${season}.`,
    )
    get('.play-errands').textContent = `Erledigte Botengänge: ${errands}`
    get('.play-player').textContent = player
      ? `Angemeldet als ${player}. Du kannst auf jedem Gerät weiterspielen.`
      : 'Du spielst ohne Konto. Der Spielstand liegt nur in diesem Browser.'
    get('.play-account').hidden = get('.play-old').hidden = !player
  }
  const show = (open: boolean) => {
    if (open) fill()
    bag.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    // From here the Tab key goes to what is in the bag.
    if (open) bag.focus({ preventScroll: true })
  }
  const reply = (yes: boolean) => {
    const tell = answer
    answer = undefined
    question.hidden = true
    tell?.(yes)
  }
  const onKey = (event: KeyboardEvent) => {
    // With these the keys belong to the browser.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    // Q lies next to the keys for walking.
    if (['q', 'i'].includes(event.key.toLowerCase())) show(!!bag.hidden)
    // The phone opens in the same place.
    else if (['j', 'p'].includes(event.key.toLowerCase())) show(false)
    else if (event.key === 'Escape') {
      if (!bag.hidden) show(false)
      else if (answer) reply(false)
    } else if (
      event.key === 'Enter' &&
      answer &&
      !(event.target instanceof HTMLButtonElement)
    )
      reply(true)
  }
  // A tap beside the bag closes it. The controller keeps its touches to itself,
  // so this has to listen before it does.
  const onTouch = ({ target }: Event) => {
    if (
      !bag.hidden &&
      target instanceof Element &&
      !bag.contains(target) &&
      !target.closest('.play-open, dialog')
    )
      show(false)
  }
  // Phaser listens on the window and would take the letters W, A, S and D.
  for (const type of ['keydown', 'keyup'] as const)
    field.addEventListener(type, (event) => {
      event.stopPropagation()
      if (event.key === 'Escape') field.blur()
    })
  // Otherwise the space bar or Enter would press a button again.
  root.addEventListener('click', (event) => {
    if (event.target instanceof HTMLButtonElement) event.target.blur()
  })
  toggle.onclick = () => show(!!bag.hidden)
  // On small screens only the distance is shown until it is tapped.
  way.onclick = () => way.classList.toggle('play-wide')
  const removeApps = [
    addApp({
      id: 'photos',
      order: 4,
      label: () => 'Fotos',
      icon: () => 'M4 1h4v1h3v9H1V2h3zM4 5v3h1v1h2V8h1V5H7V4H5v1zM5 5h2v3H5z',
      colour: '#2c8088',
      run: () => showAlbum(actions.contents().album),
    }),
    addApp({
      id: 'camp',
      colour: '#7a9a3a',
      order: 5,
      label: () => 'Zelten',
      icon: () => 'M5 1h2l5 10H8L6 6l-2 5H0z',
      run: actions.camp,
    }),
  ]
  if (actions.contents().player)
    removeApps.push(
      addApp({
        id: 'account',
        colour: '#8c5ab0',
        order: 9,
        label: () => 'Konto',
        icon: () => 'M4 1h4v4H4zM2 6h8v5H2z',
        run: () => {
          show(false)
          actions.account()
        },
      }),
    )
  get('.play-account').onclick = () => {
    show(false)
    actions.account()
  }
  get('.play-camp').onclick = () => {
    show(false)
    actions.camp()
  }
  get('.play-bind').onclick = () => {
    show(false)
    actions.bind()
  }
  get('.play-avatar').onclick = () => {
    show(false)
    actions.avatar()
  }
  get('.play-close').onclick = () => show(false)
  get('.play-yes').onclick = () => reply(true)
  get('.play-no').onclick = () => reply(false)
  form.onsubmit = (event) => {
    event.preventDefault()
    const status = form.querySelector('[role=status]')!
    status.textContent = 'Wird geladen ...'
    void actions.open(field.value).then((text) => {
      status.textContent = text
      fill()
    })
  }
  addEventListener('keydown', onKey)
  addEventListener('pointerdown', onTouch, true)
  document.body.append(root)

  return {
    way(text, metres, angle) {
      way.hidden = false
      get('.play-goal').textContent = text
      get('.play-far').textContent = `${metres} m`
      arrow.style.transform = `rotate(${angle}rad)`
    },
    ask(who, text, tell) {
      get('#play-who').textContent = who
      question.querySelector('p')!.textContent = text
      answer = tell
      question.hidden = false
    },
    reply,
    unask() {
      answer = undefined
      question.hidden = true
    },
    say(text, thing) {
      message.replaceChildren(
        ...(thing ? ['pixels' in thing ? icon(thing) : copy(thing, 1.25)] : []),
        text,
      )
      message.hidden = false
      clearTimeout(silence)
      silence = setTimeout(() => (message.hidden = true), 5000)
    },
    refresh() {
      if (!bag.hidden) fill()
    },
    remove() {
      clearTimeout(silence)
      for (const remove of removeApps) remove()
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onTouch, true)
      root.remove()
    },
  }
}
