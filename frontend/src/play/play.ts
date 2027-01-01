import { onLog } from '../camp/camp'
import { news } from '../phone/news'
import type { Dish } from '../camp/dishes'
import { foodIcon } from '../camp/food'
import { session } from '../account/account'
import { openAccount, openNoAccount } from '../account/panel'
import { openBuilder } from '../avatar/builder'
import { undress } from '../avatar/own'
import { drink, isBeer } from '../brew/beer'
import { bouquetIcon, flowerIcon } from '../flowers/bouquet'
import { bind, FLOWERS, missing } from '../flowers/flowers'
import { seatAt } from '../map/bench'
import { FREED } from '../map/gullies'
import { Album, type Photo } from '../gear/album'
import { type Catch, CATCHES, isFish } from '../gear/catches'
import type { Held } from '../gear/held'
import type { Canvas } from '../map/art'
import { type GameMap, type Item, M } from '../map/map'
import type { FlowerName } from '../map/plants'
import { fits, type Walker } from '../map/player'
import { sound } from '../sound/sound'
import type { Task } from '../todo/todo'
import {
  balance,
  BOTTLE,
  bottlesTaken,
  buy,
  COIN,
  countOf,
  GOODS,
  isCounter,
  newShop,
  type GoodName,
  goodsOn,
  nameOf,
  PAY,
  receive,
  sell,
  type Shelf,
  takeBottle,
} from './goods'
import { type Carrier, listed, move } from './freight'
import { type GulliesSaved, LATEST_GULLIES } from './game'
import { type HoldPanel, openHold } from './hold'
import { type Contents, createPanel, type Panel } from './panel'
import {
  addFood,
  DRINKS,
  eat,
  type Food,
  FOODS,
  FEED,
  isFood,
  SNACKS,
  unwrap,
} from './pantry'
import { dishFills, fill, fills, pretzels, starve } from './hunger'
import { Saves } from './saves'
import { createShopPanel, type ShopPanel } from './shop'
import {
  bottleSpots,
  type Door,
  type Errand,
  errand,
  findSpots,
  homes,
  type Spot,
} from './spots'
import { FINDS, mark, picture, STORIES, type Story } from './things'

/** From this many units a thing is picked up, and a door is reached. */
const TOUCH = 10
const AT_DOOR = 22
/** Milliseconds between two saves in the browser. */
const PAUSE = 3000

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/** What there is to do in the village: finds, errands, and saving both. */
export class Play {
  private readonly map: GameMap
  private readonly man: Walker
  private readonly saves = new Saves(session.account, () => this.catchUp())
  private readonly panel: Panel
  private readonly shop: ShopPanel
  /** The open panel for loading a trailer. */
  private loading: HoldPanel | null = null
  /** The day whose bottles lie around, counted from 1970. */
  private readonly today: () => number
  readonly clock: () => Date
  private day = -1
  private bottles: Spot[] = []
  private readonly spots: Spot[]
  /** The front doors of all homes. */
  readonly doors: Door[]
  /** Where the player is led; as long as that is so, it goes before the errands. */
  lead: { text: string; metres: number; angle: number } | null = null
  /** The way to the door of the errand, if there is one. */
  errandWay: { metres: number; angle: number } | null = null
  private readonly start: Spot
  private found = new Set<number>()
  private offers: (Errand | null)[] = []
  /** The offer that was declined, until the player leaves its door. */
  private declined: number | null = null
  private asked: number | null = null
  /** Where the player got into the boat in which they are now. */
  ashore: { x: number; y: number } | null = null
  private saved = { x: 0, y: 0, next: 0 }
  /** The part of a second that does not count for the hunger yet. */
  private waited = 0
  private readonly album = new Album(session.account?.id ?? null)
  /** Hears which device is in hand. */
  private readonly camp: () => void
  private readonly take: (held: Held | null, chosen?: true) => void

  constructor(
    map: GameMap,
    man: Walker,
    take: (held: Held | null, chosen?: true) => void = () => {},
    /** Shows the tents. */
    camp: () => void = () => {},
    today: () => number = () => Math.floor(Date.now() / 864e5),
    /** The time in the village, in the UTC fields. */
    clock: () => Date = () => new Date(),
  ) {
    this.map = map
    this.today = today
    this.clock = clock
    this.take = take
    this.camp = camp
    this.man = man
    this.start = { x: map.world.start.x * M, y: map.world.start.y * M }
    this.spots = findSpots(map)
    this.doors = homes(map)
    this.panel = createPanel({
      contents: () => this.contents(),
      giveBack: () => this.giveBack(),
      camp: () => this.camp(),
      account: () => this.account(),
      avatar: () => openBuilder(),
      take: (held) => this.hold(held),
      unwrap: () => this.unwrap(),
      bind: () => this.bind(),
    })
    this.shop = createShopPanel({
      game: () => this.saves.game,
      clock,
      buy: (name) => this.buy(name),
      sell: (name) => this.sell(name),
    })
    this.resume()
    void this.saves.refresh(true).then((news) => {
      if (news) this.resume()
    })
    document.addEventListener('visibilitychange', this.turn)
  }

  /** Call it for every frame, after the player has moved. */
  update() {
    const { man } = this
    this.spots.forEach((spot, n) => {
      if (!this.found.has(n) && far(man, spot) < TOUCH) this.pick(n)
    })
    this.collect()
    this.visit()
    this.pointTheWay()
    const now = performance.now()
    if (
      now > this.saved.next &&
      (man.x !== this.saved.x || man.y !== this.saved.y)
    )
      this.keep()
    void this.saves.send(now)
  }

  /** Sends what has changed. Call it for every frame in which `update` is not called. */
  sync() {
    void this.saves.send(performance.now())
  }

  /** Shows what a shelf of the shop holds, or closes it again. */
  browse(shelf: Shelf | null) {
    this.shop.show(shelf)
  }

  /** Lets the player choose something from a shelf that others bring. */
  choose(shelf: Shelf, order: (name: GoodName) => void) {
    this.shop.show(shelf, order)
  }

  get ordering() {
    return this.shop.ordering
  }

  /** What was ordered is there, and is paid for now. */
  deliverFood(name: GoodName): boolean {
    if (!this.buy(name)) return false
    this.say(`Hier ist deine Pizza! -${GOODS[name][0]} Taler`)
    return true
  }

  /** Pays for a ride, at most what the player has. Returns how much that is. */
  fare(price: number): number {
    const { game } = this.saves,
      paid = Math.min(price, balance(game))
    if (!paid) return 0
    ;(game.shop ??= newShop()).spent += paid
    this.keep()
    return paid
  }

  get browsing() {
    return this.shop.shelf
  }

  /** Is there a question the player has not answered yet? */
  get asking() {
    return this.asked !== null
  }

  answer(yes: boolean) {
    this.panel.reply(yes)
  }

  /** The things and marks in a part of the map. */
  items(x: number, y: number, w: number, h: number): Item[] {
    const items: Item[] = [],
      add = (id: Spot, c: Item['c'], bottom: number, base: number) => {
        if (id.x > x - c.w && id.x < x + w + c.w && bottom > y)
          if (bottom - c.h < y + h)
            items.push({
              id,
              c,
              x: Math.floor(id.x - c.w / 2),
              y: bottom - c.h,
              base,
            })
      }
    this.spots.forEach((spot, n) => {
      if (!this.found.has(n))
        add(spot, picture(FINDS[n % FINDS.length]), spot.y + 2, spot.y)
    })
    const taken = bottlesTaken(this.saves.game, this.day)
    this.bottles.forEach((spot, n) => {
      if (!taken.includes(n)) add(spot, picture(BOTTLE), spot.y + 2, spot.y)
    })
    const { active } = this.saves.game.errands,
      // Above the roof edge, in front of everything that stands around.
      over = (door: Door, kind: 'offer' | 'goal') =>
        add(door, mark(kind), door.y - 34, 1e6)
    if (active !== null) {
      const goal = this.offers[active]?.to
      if (goal) over(goal, 'goal')
    } else
      for (const from of new Set(this.offers.map((offer) => offer?.from)))
        if (from) over(from, 'offer')
    return items
  }

  /** Where the current errand leads, if there is one. */
  get goal(): Spot | null {
    const { active } = this.saves.game.errands
    return (active !== null && this.offers[active]?.to) || null
  }

  /** How far it is to the nearest thing not found yet. */
  nearestFind(): number {
    let nearest = Infinity
    this.spots.forEach((spot, n) => {
      if (!this.found.has(n)) nearest = Math.min(nearest, far(this.man, spot))
    })
    return nearest
  }

  /** How many of today's deposit bottles still lie around. */
  get bottlesLeft() {
    return this.bottles.length - bottlesTaken(this.saves.game, this.day).length
  }

  /** The errands for the to-do list. The one that the player is on comes first. */
  errands(): Task[] {
    const { active, done } = this.saves.game.errands,
      tasks: Task[] = []
    this.offers.forEach((offer, n) => {
      if (!offer) return
      const { giver, gift, receiver } = this.story(offer),
        { from, to } = offer,
        id = `errand-${n}-${done[n]}`
      if (n === active)
        tasks.unshift({
          id,
          title: `${gift.name} abgeben`,
          text: `${receiver} wartet, ${to.street}.`,
          at: to,
        })
      else
        tasks.push({
          id,
          title: `${giver} braucht Hilfe`,
          text:
            active === null
              ? `Botengang, ${from.street}.`
              : `${from.street}. Bring erst weg, was du trägst.`,
          at: from,
        })
    })
    return tasks
  }

  /** The saved game, for the camp. */
  get game() {
    return this.saves.game
  }

  /** Takes something from the bag in hand. */
  hold(held: Held | null) {
    this.game.device = held
    this.keep()
    this.take(held, true)
  }

  /**
   * Eats what is in hand. Returns whether there was something. `cheers` is the name
   * of whoever drinks beer with the player.
   */
  eat(food: Food, cheers?: string): boolean {
    const left = eat(this.game, food)
    if (left === null) return false
    const taste =
        food === 'hotCocoa'
          ? 'schön warm'
          : DRINKS.includes(food)
            ? 'erfrischend'
            : 'lecker',
      told = cheers ? `Prost, ${cheers}!` : `${SNACKS[food]}: ${taste}!`
    if (isBeer(food)) drink(this.game, food, Date.now())
    fill(this.game, fills(food))
    this.tell(
      `${told} ${left ? `Du hast noch ${left}.` : 'Das war der Rest.'}`,
      foodIcon(food),
    )
    if (left) this.keep()
    else this.hold(null)
    return true
  }

  /** What was made at a camp is eaten. */
  dine(dish: Dish) {
    fill(this.game, dishFills(dish))
    this.keep()
  }

  /** Time passes, and the player gets hungry. Returns how many pretzels are left. */
  live(seconds: number): number {
    this.waited += seconds
    const whole = Math.floor(this.waited)
    this.waited -= whole
    if (whole && starve(this.game, whole))
      this.tell(
        'Dein Magen knurrt. Bis du etwas isst, kannst du nur kurz sprinten.',
        foodIcon('pretzel'),
      )
    return pretzels(this.game)
  }

  /** An animal eats the feed out of the player's hand. Returns whether there was some. */
  feed(): boolean {
    const left = eat(this.game, FEED)
    if (left === null) return false
    this.tell(
      `Das schmeckt! ${left ? `Du hast noch ${left} Mal Wildfutter.` : 'Das war das letzte Wildfutter.'}`,
      foodIcon(FEED),
    )
    if (left) this.keep()
    else this.hold(null)
    return true
  }

  private sell(name: GoodName) {
    if (!sell(this.game, name)) return false
    this.keep()
    sound.effect('accept')
    this.panel.refresh()
    // The last one may have been in the hand.
    if (this.game.device === name && !countOf(this.game, name)) this.hold(null)
    return true
  }

  private unwrap() {
    const inside = unwrap(this.game)
    if (!inside) return
    const [food, count] = inside
    this.keep()
    sound.effect('thanks')
    this.tell(`Im Geschenk: ${count} Mal ${FOODS[food]}!`, foodIcon(food))
  }

  /** Shows the bag beside an open trailer, to load things into it. */
  openHold(carrier: Carrier) {
    this.closeHold()
    this.loading = openHold(
      carrier,
      () => this.game,
      (what, count, into) => {
        const { game } = this,
          n = move(game, carrier, what, count, into)
        if (!n) return 0
        // Whoever had the last one in hand has put it away.
        if (
          game.device === what &&
          !listed(game, 'bag').some(([one]) => one === what)
        )
          this.hold(null)
        else this.keep()
        sound.effect('wood')
        this.panel.refresh()
        return n
      },
    )
  }

  closeHold() {
    this.loading?.close()
    this.loading = null
  }

  /** What the shop sells only now. */
  get season(): string {
    return goodsOn('season', this.clock()).map(nameOf).join(', ')
  }

  /** Hears how many Taler admins ever gave the player. */
  receive(gifts: number) {
    const coins = receive(this.game, gifts)
    if (!coins) return
    this.keep()
    news.add({
      id: `coins:${gifts}:`,
      topic: 'coins',
      text: `Du hast ${coins.toLocaleString('de-DE')} Taler geschenkt bekommen!`,
    })
    this.shop.refresh()
  }

  /** Says something with a picture. */
  tell(text: string, picture?: Canvas) {
    this.panel.say(text, picture)
    this.panel.refresh()
  }

  /** Counts what was caught; fish can be fried at a camp. */
  caught(what: Catch) {
    const catches = (this.saves.game.catches ??= {})
    catches[what] = (catches[what] ?? 0) + 1
    if (isFish(what)) addFood(this.game, 'fish')
    this.keep()
    this.panel.refresh()
  }

  /** The player has freed a blocked gully. */
  freed(id: number) {
    this.count((this.game.gullies ??= { freed: 0, last: [] }), id, FREED)
  }

  /** A sweeper has freed a gully that the player has reported. */
  reported(id: number) {
    this.count(
      (this.game.reports ??= { freed: 0, last: [] }),
      id,
      `Der Gully ist frei. Danke fürs Melden! +${PAY.report} Taler`,
    )
  }

  /** Each gully pays once. */
  private count(gullies: GulliesSaved, id: number, thanks: string) {
    if (gullies.last.includes(id)) return
    gullies.freed++
    gullies.last = [...gullies.last, id].slice(-LATEST_GULLIES)
    this.keep()
    sound.effect('thanks')
    this.panel.say(thanks, COIN)
    this.panel.refresh()
  }

  /** Counts a job that was done with a vehicle and returns what it pays. */
  worked(trade: string, times = 1): number {
    const coins = (PAY.jobs[trade] ?? 0) * times
    if (coins) {
      const jobs = (this.game.jobs ??= {})
      jobs[trade] = (jobs[trade] ?? 0) + times
      this.keep()
      sound.effect('thanks')
      this.panel.refresh()
    }
    return coins
  }

  /** Puts a flower into the bag. */
  picked(name: FlowerName) {
    const flowers = (this.game.flowers ??= {})
    flowers[name] = (flowers[name] ?? 0) + 1
    this.keep()
    sound.effect('find')
    const few = missing(this.game)
    this.tell(
      `${FLOWERS[name]} gepflückt. ${few ? `Noch ${few} bis zum Strauß.` : 'In der Tasche kannst du einen Strauß binden.'}`,
      flowerIcon(name),
    )
  }

  photographed(photo: Photo) {
    const kept = this.album.add(photo)
    this.panel.say(
      kept
        ? `Foto im Album: ${photo.text}`
        : 'Das Foto bleibt nur bis zum Neuladen, der Browser hat keinen Platz.',
    )
    this.panel.refresh()
  }

  say(text: string, what?: Catch) {
    this.panel.say(text, what && CATCHES[what])
  }

  close() {
    this.leave()
    document.removeEventListener('visibilitychange', this.turn)
    this.closeHold()
    this.panel.remove()
    this.shop.remove()
  }

  private leave() {
    this.keep()
    void this.saves.send(performance.now(), true)
  }

  /** The page was hidden, or is seen again after the player may have played elsewhere. */
  private readonly turn = () => {
    if (document.visibilityState === 'hidden') this.leave()
    else
      void this.saves.refresh().then((news) => {
        if (news) this.catchUp()
      })
  }

  /** The game holds progress from elsewhere. The player stays where they are. */
  private catchUp() {
    const { game } = this.saves
    this.found = new Set(game.finds)
    this.offers = game.errands.done.map((_, offer) => this.offer(offer))
    // Whoever still stands at a door with an errand is asked again.
    this.asked = this.declined = null
    this.panel.unask()
    this.panel.refresh()
    this.loading?.refresh()
  }

  /** Takes over a game that was loaded. */
  private resume() {
    const { game } = this.saves,
      { place } = game
    this.catchUp()
    // The map may have changed since: nobody shall be stuck in a wall.
    const { x, y } =
      place &&
      (fits(this.map.forSwimmers, place.x, place.y) ||
        seatAt(this.map.seats, place.x, place.y) ||
        // On a log at the camp, which is not on the map yet.
        (game.camp?.at && onLog(game.camp.at, place)))
        ? place
        : this.start
    Object.assign(this.man, { x, y, step: 0 })
    this.saved = { x, y, next: 0 }
    this.shop.show(null)
    this.take(game.device === undefined ? 'torch' : game.device)
  }

  private bind() {
    const { game } = this.saves
    if (!bind(game)) return
    this.hold('bouquet')
    sound.effect('accept')
    this.tell('Dein Blumenstrauß ist fertig.', bouquetIcon(game.bouquet!))
  }

  keep() {
    const { x, y } = this.ashore ?? this.man
    this.saves.game.place = { x: Math.round(x), y: Math.round(y) }
    this.saves.keep()
    this.saved = {
      x: this.man.x,
      y: this.man.y,
      next: performance.now() + PAUSE,
    }
  }

  private offer(offer: number) {
    const done = this.saves.game.errands.done[offer]
    return errand(this.doors, this.start, offer, done)
  }

  private story(errand: Errand): Story {
    return STORIES[errand.story % STORIES.length]
  }

  private pick(n: number) {
    const thing = FINDS[n % FINDS.length]
    this.found.add(n)
    this.saves.game.finds.push(n)
    this.keep()
    sound.effect('find')
    this.panel.say(
      `${thing.name} gefunden! ${this.found.size} von ${this.spots.length}. +${PAY.find} Taler`,
      thing,
    )
    this.panel.refresh()
  }

  /** Every day other deposit bottles lie around. */
  private collect() {
    const { game } = this.saves,
      day = this.today()
    if (day !== this.day) {
      this.day = day
      this.bottles = bottleSpots(this.map, day)
    }
    this.bottles.forEach((spot, n) => {
      if (far(this.man, spot) >= TOUCH || bottlesTaken(game, day).includes(n))
        return
      takeBottle(game, day, n)
      this.keep()
      sound.effect('find')
      this.panel.say(`Pfandflasche gefunden! +${PAY.bottle} Taler`, BOTTLE)
      this.panel.refresh()
    })
  }

  private buy(name: GoodName) {
    if (!buy(this.saves.game, name)) return false
    // It is handed over the counter, to be drunk while it is hot or cold.
    if (isFood(name) && isCounter(this.shop.shelf ?? GOODS[name][1]))
      this.hold(name)
    else this.keep()
    sound.effect('accept')
    this.panel.refresh()
    return true
  }

  /** Whoever stands at a door is asked, or hands over what they carry. */
  private visit() {
    const { errands } = this.saves.game,
      at = (door?: Door) => !!door && far(this.man, door) < AT_DOOR
    if (errands.active !== null) {
      if (at(this.offers[errands.active]?.to)) this.deliver(errands.active)
      return
    }
    const here = this.offers.findIndex((offer) => at(offer?.from))
    if (here !== this.declined) this.declined = null
    if (this.asked !== null && here !== this.asked) {
      this.panel.unask()
      this.asked = null
    }
    if (here < 0 || this.asked !== null || this.declined !== null) return
    const story = this.story(this.offers[here]!)
    this.asked = here
    this.panel.ask(story.giver, story.asks, (yes) => {
      this.asked = null
      if (!yes) {
        this.declined = here
        return
      }
      // Not the one from above: the game may have been put together with another since.
      this.saves.game.errands.active = here
      this.keep()
      sound.effect('accept')
      this.panel.say(`${story.gift.name} eingepackt.`, story.gift)
      this.panel.refresh()
    })
  }

  private deliver(offer: number) {
    const { errands } = this.saves.game,
      story = this.story(this.offers[offer]!)
    errands.done[offer]++
    errands.active = null
    this.offers[offer] = this.offer(offer)
    this.keep()
    sound.effect('thanks')
    this.panel.say(`${story.receiver}: ${story.thanks} +${PAY.errand} Taler`)
    this.panel.refresh()
  }

  private giveBack() {
    this.saves.game.errands.active = null
    this.keep()
  }

  private pointTheWay() {
    const { man, offers, lead, errandWay } = this,
      { active } = this.saves.game.errands
    if (lead)
      return this.panel.way(
        lead.text,
        Math.round(lead.metres / 5) * 5,
        lead.angle,
      )
    let text = 'Jemand braucht Hilfe',
      goal: Door | undefined
    if (active !== null && offers[active]) {
      goal = offers[active].to
      text = `${this.story(offers[active]).receiver}, ${goal.street}`
      if (errandWay)
        return this.panel.way(
          text,
          Math.round(errandWay.metres / 5) * 5,
          errandWay.angle,
        )
    } else
      for (const offer of offers)
        if (offer && (!goal || far(man, offer.from) < far(man, goal)))
          goal = offer.from
    if (!goal) return
    this.panel.way(
      text,
      Math.round(far(man, goal) / M / 5) * 5,
      Math.atan2(goal.y - man.y, goal.x - man.x),
    )
  }

  private contents(): Contents {
    const { game } = this.saves,
      { active, done } = game.errands,
      errand = active === null ? null : this.offers[active],
      finds = Array<number>(FINDS.length).fill(0)
    for (const n of this.found) finds[n % FINDS.length]++
    return {
      carried: errand && {
        ...this.story(errand),
        street: errand.to.street,
      },
      finds,
      game,
      coins: balance(game),
      errands: done.reduce((a, b) => a + b, 0),
      season: this.season,
      device: game.device === undefined ? 'torch' : game.device,
      catches: game.catches ?? {},
      album: this.album,
    }
  }

  private async open(code: string) {
    const result = await this.saves.open(code)
    if (result === 'offline') return 'Der Server ist gerade nicht erreichbar.'
    if (result === 'unknown') return 'Zu diesem Code gibt es keinen Spielstand.'
    this.resume()
    return 'Spielstand geladen.'
  }

  /** Shows the player's account, where they can also sign out. */
  account() {
    if (!session.account) return openNoAccount()
    openAccount(session.account, {
      load: (code) => this.open(code),
      save: async () => {
        this.keep()
        await this.saves.send(performance.now(), true)
        if (!this.saves.isSent)
          throw new Error(
            'Dein Spielstand ist noch nicht gespeichert. Bitte versuche es gleich noch einmal.',
          )
      },
      end: () => {
        this.saves.end()
        undress()
      },
    })
  }
}
