import { foodIcon } from '../camp/food'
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
  type GoodName,
  goodsOn,
  nameOf,
  owns,
  PIXELS,
  priceOf,
  type Shelf,
  SHELVES,
  wanted,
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
  show(shelf: Shelf | null): void
  /** Shows how many Taler there are now. */
  refresh(): void
  remove(): void
}

const image = (name: GoodName) =>
  isFood(name)
    ? copy(foodIcon(name), 2)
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
    leave = () => {}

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
      names = wanted(shelf).filter(has),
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
    else if (buy(name)) {
      const count = countOf(game(), name)
      status.textContent = `${nameOf(name)} gekauft.${count ? ` Du hast ${count}.` : ''}`
    } else status.textContent = `Dir fehlen noch ${missing} Taler.`
    refresh()
  }
  const show = (shelf: Shelf | null) => {
    if (shelf === open) return
    leave()
    if (!shelf) return
    status.textContent =
      shelf === 'brewing'
        ? 'Antippen zum Kaufen. Bier nehmen wir auch!'
        : shelf === 'lake' || shelf === 'pub'
          ? 'Antippen, dann hast du es gleich in der Hand'
          : shelf === 'stall'
            ? wanted(shelf).some((name) => countOf(game(), name))
              ? 'Antippen zum Verkaufen'
              : 'Wir kaufen Gemüse, Eier und Milch. Bring gern etwas vorbei!'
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
    leave = onPhone(SHELVES[shelf], root, () => (open = null))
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
    show,
    refresh,
    remove: () => leave(),
  }
}
