import { foodIcon } from '../camp/food'
import { type Beer, BEER_NAMES } from '../brew/beer'
import { copy } from '../gear/panel'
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
  PAY,
  PIXELS,
  type Shelf,
  SHELVES,
} from './goods'
import { FOODS, isFood } from './pantry'
import { picture } from './things'

interface Actions {
  game(): Game
  /** The time in the village, in the UTC fields. */
  clock(): Date
  /** Buys one piece. Returns whether that was possible. */
  buy(name: GoodName): boolean
  /** Sells one beer. Returns whether there was one. */
  sell(beer: Beer): boolean
}

/** What stands on a shelf of the shop, to be bought with a tap. */
export interface ShopPanel {
  readonly shelf: Shelf | null
  show(shelf: Shelf | null): void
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
  root.className = 'play'
  root.innerHTML = `
    <div class="play-bag shop" tabindex="-1" role="dialog" aria-labelledby="shop-shelf" hidden>
      <header><strong id="shop-shelf"></strong><span class="shop-coins"></span></header>
      <div class="shop-goods"></div>
      <footer><span role="status"></span><button type="button" class="shop-close" data-key="Esc" data-icon="check">Fertig</button></footer>
    </div>`
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!,
    dialog = get('.shop'),
    status = get('[role=status]'),
    list = get('.shop-goods')
  let open: Shelf | null = null

  /** A tap changes the buttons and does not replace them, so that the focus stays. */
  const buttons = new Map<GoodName, HTMLButtonElement>()
  const refresh = () => {
    const coins = balance(game())
    get('.shop-coins').replaceChildren(String(coins), copy(picture(COIN), 2))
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
  /** The beers of the player, which the shop buys. */
  const offers = () =>
    BEER_NAMES.filter((beer) => game().pantry?.[beer]).map((beer) => {
      const button = document.createElement('button'),
        label = document.createElement('span'),
        price = document.createElement('span'),
        write = () =>
          (label.textContent = `${FOODS[beer]} (${game().pantry?.[beer] ?? 0})`)
      button.type = 'button'
      button.className = 'shop-sell'
      button.title = `${FOODS[beer]} verkaufen`
      write()
      price.className = 'shop-price'
      price.replaceChildren(`+${PAY.beer}`, copy(picture(COIN), 1.5))
      price.setAttribute('aria-label', `bringt ${PAY.beer} Taler`)
      button.append(copy(foodIcon(beer), 2), label, price)
      button.onclick = () => {
        status.textContent = sell(beer)
          ? `${FOODS[beer]} verkauft. Danke!`
          : 'Davon hast du keins mehr.'
        write()
        button.setAttribute('aria-disabled', String(!game().pantry?.[beer]))
        refresh()
      }
      return button
    })
  const pick = (name: GoodName) => {
    const [price] = GOODS[name],
      missing = price - balance(game())
    if (owns(game(), name)) status.textContent = 'Das hast du schon.'
    else if (buy(name)) {
      const count = countOf(game(), name)
      status.textContent = `${nameOf(name)} gekauft.${count ? ` Du hast ${count}.` : ''}`
    } else status.textContent = `Dir fehlen noch ${missing} Taler.`
    refresh()
  }
  const show = (shelf: Shelf | null) => {
    if (shelf === open) return
    open = shelf
    dialog.hidden = !shelf
    if (!shelf) return
    get('strong').textContent = SHELVES[shelf]
    status.textContent =
      shelf === 'brewing'
        ? 'Antippen zum Kaufen. Bier nehmen wir auch!'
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
    list.replaceChildren(
      ...buttons.values(),
      ...(shelf === 'brewing' ? offers() : []),
    )
    refresh()
    dialog.scrollTop = 0
    // From here the Tab key goes to the goods.
    dialog.focus({ preventScroll: true })
  }
  // Otherwise the space bar would buy once more instead of jumping.
  root.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest('button')
    if (event.detail) button?.blur()
  })
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') show(null)
  }
  get('.shop-close').onclick = () => show(null)
  addEventListener('keydown', onKey)
  document.body.append(root)
  return {
    get shelf() {
      return open
    },
    show,
    remove() {
      removeEventListener('keydown', onKey)
      root.remove()
    },
  }
}
