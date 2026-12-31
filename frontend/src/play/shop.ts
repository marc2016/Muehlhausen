import { foodIcon } from '../camp/food'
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
  PIXELS,
  type Shelf,
  SHELVES,
} from './goods'
import { isFood } from './pantry'
import { picture } from './things'

interface Actions {
  game(): Game
  /** The time in the village, in the UTC fields. */
  clock(): Date
  /** Buys one piece. Returns whether that was possible. */
  buy(name: GoodName): boolean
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

export function createShopPanel({ game, clock, buy }: Actions): ShopPanel {
  const root = document.createElement('div')
  root.className = 'play'
  root.innerHTML = `
    <div class="play-bag shop" role="dialog" aria-labelledby="shop-shelf" hidden>
      <header><strong id="shop-shelf"></strong><span class="shop-coins"></span></header>
      <div class="shop-goods"></div>
      <footer><span role="status"></span><button type="button" class="shop-close">Fertig</button></footer>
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
    status.textContent = 'Antippen zum Kaufen'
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
    list.replaceChildren(...buttons.values())
    refresh()
    dialog.scrollTop = 0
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
