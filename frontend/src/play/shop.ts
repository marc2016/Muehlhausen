import { foodIcon } from '../camp/food'
import { bouquetIcon } from '../flowers/bouquet'
import { BUNCHES, isBunch, LEAST } from '../flowers/flowers'
import { own } from '../avatar/own'
import { isBeer } from '../brew/beer'
import { copy } from '../gear/panel'
import { onPhone } from '../phone/case'
import type { Game } from './game'
import {
  balance,
  COIN,
  countOf,
  GOODS,
  isCounter,
  type GoodName,
  goodsOn,
  nameOf,
  owns,
  PIXELS,
  priceOf,
  type Shelf,
  SHELVES,
  boughtAt,
} from './goods'
import { isFood } from './pantry'
import { picture } from './things'

interface Actions {
  game(): Game
  /** The time in the village, in the UTC fields. */
  clock(): Date
  /** Buys one piece. Returns whether that was possible. */
  buy(name: GoodName): boolean
  /** Sells one piece. Returns whether there was one. */
  sell(name: GoodName): boolean
}

/** What stands on a shelf of the shop, to be bought with a tap. */
export interface ShopPanel {
  readonly shelf: Shelf | null
  /** With `order` a tap does not buy, but tells what is wanted. */
  show(shelf: Shelf | null, order?: (name: GoodName) => void): void
  /** Something is chosen that others bring. */
  readonly ordering: boolean
  /** Shows how many Taler there are now. */
  refresh(): void
  remove(): void
}

const image = (name: GoodName) =>
  isFood(name)
    ? copy(foodIcon(name), 2)
    : isBunch(name)
      ? copy(bouquetIcon(Array(LEAST).fill(BUNCHES[name][0])), 2)
      : copy(picture({ name, pixels: PIXELS[name] }), 2.6)

export function createShopPanel({
  game,
  clock,
  buy,
  sell,
}: Actions): ShopPanel {
  const root = document.createElement('div')
  root.className = 'phone-page shop'
  root.innerHTML = `
    <header><span role="status"></span><span class="shop-coins"></span></header>
    <div class="shop-goods"></div>`
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!,
    status = get('[role=status]'),
    list = get('.shop-goods')
  let open: Shelf | null = null,
    leave = () => {},
    wanted: ((name: GoodName) => void) | undefined

  /** A tap changes the buttons and does not replace them, so that the focus stays. */
  const buttons = new Map<GoodName, HTMLButtonElement>()
  const refresh = () => {
    const coins = balance(game())
    get('.shop-coins').replaceChildren(String(coins), copy(picture(COIN), 1.5))
    get('.shop-coins').setAttribute('aria-label', `${coins} Taler`)
    for (const [name, button] of buttons) {
      const [price] = GOODS[name],
        has = owns(game(), name)
      button.setAttribute('aria-disabled', String(has || coins < price))
      const cost = button.querySelector('.shop-price')!
      if (has) cost.textContent = 'Hast du'
      else {
        cost.replaceChildren(String(price), copy(picture(COIN), 1.5))
        cost.setAttribute('aria-label', `${price} Taler`)
      }
    }
  }
  /** A button that sells, with what it brings on it. */
  const seller = (title: string, icon: HTMLElement | null) => {
    const button = document.createElement('button'),
      label = document.createElement('span'),
      price = document.createElement('span')
    button.type = 'button'
    button.className = 'shop-sell'
    button.title = title
    price.className = 'shop-price'
    button.append(...(icon ? [icon] : []), label, price)
    const write = (text: string, coins: number, none: boolean) => {
      label.textContent = text
      price.replaceChildren(`+${coins}`, copy(picture(COIN), 1.5))
      price.setAttribute('aria-label', `bringt ${coins} Taler`)
      button.setAttribute('aria-disabled', String(none))
    }
    return { button, write }
  }
  /** What the player has of the things that the shelf buys. */
  const offers = (shelf: Shelf) => {
    const has = (name: GoodName) => countOf(game(), name) ?? 0,
      names = boughtAt(shelf).filter(has),
      worth = () =>
        names.reduce((sum, name) => sum + has(name) * priceOf(name), 0),
      rows = names.map((name) => ({
        name,
        ...seller(`${nameOf(name)} verkaufen`, image(name)),
      })),
      all = seller('Alles verkaufen', copy(picture(COIN), 2.6)),
      write = () => {
        for (const { name, write } of rows)
          write(`${nameOf(name)} (${has(name)})`, priceOf(name), !has(name))
        all.write('Alles verkaufen', worth(), !worth())
        refresh()
      }
    for (const { name, button } of rows)
      button.onclick = () => {
        status.textContent = sell(name)
          ? `${nameOf(name)} verkauft. Danke!`
          : 'Davon hast du nichts mehr.'
        write()
      }
    all.button.onclick = () => {
      const coins = worth()
      for (const name of names) for (let n = has(name); n > 0; n--) sell(name)
      status.textContent = coins
        ? `Verkauft! ${coins} Taler`
        : 'Du hast nichts mehr zum Verkaufen.'
      write()
    }
    write()
    return [
      // Beer is sold one by one, since most want to keep some.
      ...(shelf === 'stall' && names.length ? [all.button] : []),
      ...rows.map(({ button }) => button),
    ]
  }
  const pick = (name: GoodName) => {
    const [price] = GOODS[name],
      missing = price - balance(game())
    if (isBeer(name) && own.look.child && name !== 'maltBeer')
      status.textContent = 'Bier ist nur für Erwachsene. Magst du ein Malzbier?'
    else if (owns(game(), name)) status.textContent = 'Das hast du schon.'
    else if (wanted && missing <= 0) {
      const order = wanted
      leave()
      order(name)
      return
    } else if (buy(name)) {
      const count = isBunch(name) ? 0 : countOf(game(), name)
      status.textContent = `${nameOf(name)} gekauft.${count ? ` Du hast ${count}.` : ''}`
    } else status.textContent = `Dir fehlen noch ${missing} Taler.`
    refresh()
  }
  const show = (shelf: Shelf | null, order?: (name: GoodName) => void) => {
    if (shelf === open && order === wanted) return
    leave()
    if (!shelf) return
    wanted = order
    status.textContent = order
      ? 'Antippen zum Bestellen. Bezahlt wird beim Boten.'
      : shelf === 'brewing'
        ? 'Antippen zum Kaufen. Bier nehmen wir auch!'
        : isCounter(shelf)
          ? 'Antippen, dann hast du es gleich in der Hand'
          : shelf === 'stall'
            ? boughtAt(shelf).some((name) => countOf(game(), name))
              ? 'Antippen zum Verkaufen'
              : 'Der Hofladen kauft Gemüse, Eier und Milch. Bring gern etwas vorbei!'
            : shelf === 'flowers'
              ? 'Antippen zum Kaufen. Den Strauß bindest du in der Tasche.'
              : shelf === 'books'
                ? 'Antippen zum Kaufen. Lesen kannst du in der Tasche.'
                : 'Antippen zum Kaufen'
    buttons.clear()
    for (const name of goodsOn(shelf, clock())) {
      const button = document.createElement('button'),
        label = document.createElement('span'),
        price = document.createElement('span')
      button.type = 'button'
      label.textContent = nameOf(name)
      price.className = 'shop-price'
      button.append(image(name), label, price)
      button.onclick = () => pick(name)
      buttons.set(name, button)
    }
    list.replaceChildren(...buttons.values(), ...offers(shelf))
    refresh()
    leave = onPhone(SHELVES[shelf], root, () => {
      open = null
      wanted = undefined
    })
    open = shelf
  }
  // Otherwise the space bar would buy once more instead of jumping.
  root.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest('button')
    if (event.detail) button?.blur()
  })
  return {
    get shelf() {
      return open
    },
    get ordering() {
      return !!wanted
    },
    show,
    refresh,
    remove: () => leave(),
  }
}
