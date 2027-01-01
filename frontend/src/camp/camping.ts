import type { Canvas } from '../map/art'
import type { GameMap } from '../map/map'
import { M } from '../map/map'
import type { Walker } from '../map/player'
import { campingGear, FOODS } from '../play/pantry'
import type { Game } from '../play/game'
import type { Effect } from '../sound/effects'
import {
  atFire,
  atKeg,
  atStove,
  atTent,
  BURNS,
  type Camp,
  findPlace,
  newCamp,
  onLog,
  type Place,
  type Pose,
  POSES,
  WOOD,
  yardOf,
} from './camp'
import {
  type Dish,
  missing,
  recipe,
  roasted,
  type Roasted,
  useUp,
} from './dishes'
import { dishIcon } from './food'
import { chooseDish, chooseTent, type RoastPanel, roastPanel } from './panel'
import { showStars } from './stars'

/** What the camp needs from the game. */
export interface Surroundings {
  map: GameMap
  man: Walker
  game(): Game
  /** Saves the game. */
  keep(): void
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
  /** Can a part of the camp stand on this point? */
  free(x: number, y: number): boolean
  /** The camps of the others. */
  others(): Iterable<Camp>
  night(): boolean
  /** Fills up the stamina and makes it last longer for so many seconds. */
  rest(seconds: number): void
  /** The player eats what was made. */
  dine(dish: Dish): void
  /** Is the button held that roasts? */
  holding(): boolean
  /** Brewing at the camp, which goes on in `brew/brewing.ts`. */
  beer?: {
    brew(): void
    /** Is there a cask at the camp, and what is in it? */
    hasCask(): boolean
    casks(): void
  }
}

/** Something that can be done here, for a button. */
export interface Deed {
  label: string
  run(): void
}

const COOKS = 4
const RESTED = 5
/** For so many seconds sprinting is easier after eating and after sleeping. */
const FED = 120
const FRESH = 300
/** Firewood lies under trees up to 60 metres from the camp; each has some again after a while. */
const AROUND = 60 * M
const REACH = 20
/** Up to so many pieces are picked up under trees. */
const GATHERED = 9
const GROWS = 180
const TREES = new Set([
  'tree',
  'spruce',
  'pollard',
  'willow',
  'hollow_tree',
  'ivy_tree',
])

const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y)

/** The player's camp, and what they do at any camp. */
export class Camping {
  private readonly around: Surroundings
  private readonly now: () => number
  /** What the player does, since when in seconds, and where they were then. */
  private doing: { pose: Pose; since: number; at: Place } | null = null
  private dish: Dish | null = null
  private heat = 0
  private held = false
  private roast?: RoastPanel
  private closeDialog?: () => void
  /** The trees near the camp, and when each has wood again. */
  private trees: { for: string; list: (Place & { again: number })[] } = {
    for: '',
    list: [],
  }

  constructor(around: Surroundings, now: () => number = Date.now) {
    this.around = around
    this.now = now
  }

  private get saved() {
    return (this.around.game().camp ??= newCamp())
  }

  /** The player's camp as others see it. */
  get own(): Camp | undefined {
    const { at, tent, colour, burns = 0 } = this.saved
    return (
      at && {
        ...at,
        tent,
        colour,
        ...(burns > this.now() && { fire: true as const }),
        ...(!campingGear(this.around.game()).stove && { bare: true as const }),
        ...(this.around.beer?.hasCask() && { keg: true as const }),
      }
    )
  }

  get pose(): Pose | undefined {
    return this.doing?.pose
  }

  get asleep() {
    return this.pose === POSES.sleep
  }

  /** Are the hands or eyes needed here, so that nothing else can be done? */
  get busy() {
    return !!this.doing && this.pose !== POSES.guitar
  }

  /** How the food over the fire looks. */
  get food(): Roasted | undefined {
    return this.pose === POSES.roast ? roasted(this.heat) : undefined
  }

  update(seconds: number) {
    const { doing, around } = this
    if (!doing) return
    if (far(doing.at, around.man) > 4) return this.stop()
    const before = doing.since
    doing.since += seconds
    if (this.asleep && before < RESTED && doing.since >= RESTED) {
      around.rest(FRESH)
      around.say('Ausgeschlafen! Fünf Minuten lang kannst du länger sprinten.')
    }
    if (doing.pose === POSES.cook && doing.since >= COOKS) this.serve('golden')
    if (doing.pose === POSES.roast) this.turn(seconds)
  }

  /** Ends whatever the player does here. */
  stop() {
    this.roast?.remove()
    this.roast = undefined
    this.doing = this.dish = null
  }

  /** Everything that can be done here; the first is the most important. */
  deeds(): Deed[] {
    const { around, own } = this,
      { man } = around
    if (this.asleep) return [{ label: 'Aufstehen', run: () => this.stop() }]
    if (this.busy) return []
    const deeds: Deed[] = [],
      camp = [...(own ? [own] : []), ...around.others()].find(
        (c) =>
          atFire(c, man) ||
          atStove(c, man) ||
          atTent(c, man) ||
          (!!c.keg && atKeg(c, man)),
      )
    if (camp) {
      const mine = camp === own,
        left = (this.saved.burns ?? 0) - this.now()
      if (atFire(camp, man)) {
        if (camp.fire)
          deeds.push({ label: 'Rösten', run: () => this.choose(true) })
        else if (mine)
          deeds.push({ label: 'Anzünden', run: () => this.light() })
      }
      if (onLog(camp, man)) {
        deeds.push(
          this.doing
            ? { label: 'Aufhören', run: () => this.stop() }
            : { label: 'Gitarre', run: () => this.start(POSES.guitar) },
        )
        if (around.night())
          deeds.push({ label: 'Sterne', run: () => this.stars() })
        return deeds
      }
      const { beer } = around
      if (mine && camp.fire && atFire(camp, man))
        if (beer && campingGear(around.game()).kettle)
          deeds.push({ label: 'Brauen', run: () => beer.brew() })
      if (mine && camp.keg && atKeg(camp, man))
        deeds.push({ label: 'Fass', run: () => beer!.casks() })
      if (atStove(camp, man) && (mine || !camp.bare))
        deeds.push({
          label: 'Kochen',
          run: () =>
            camp.bare
              ? around.say('Einen Campingkocher bekommst du im Dorfladen.')
              : this.choose(false),
        })
      if (atTent(camp, man))
        deeds.push({ label: 'Schlafen', run: () => this.start(POSES.sleep) })
      if (atTent(camp, man) && mine)
        deeds.push({ label: 'Abbauen', run: () => this.strike() })
      if (mine && camp.fire && atFire(camp, man) && left < BURNS - 60_000)
        deeds.push({ label: 'Nachlegen', run: () => this.light() })
    } else if (this.tree())
      deeds.push({ label: 'Holz sammeln', run: () => this.gather() })
    return deeds
  }

  /** Lets the player choose a tent, and pitch or strike it. */
  open() {
    if (this.busy) return
    if (!campingGear(this.around.game()).tent)
      return this.around.say(
        'Du hast noch kein Zelt. Im Dorfladen in der Bruchstraße gibt es eins.',
      )
    this.closeDialog?.()
    const { saved } = this
    this.closeDialog = chooseTent(
      saved,
      (tent, colour) => {
        saved.tent = tent
        saved.colour = colour
        this.pitch()
      },
      () => this.strike(),
    )
  }

  /** Lies down in a bed that is no tent. */
  lieDown() {
    this.start(POSES.sleep)
  }

  /** Chooses a dish for a stove that is no part of a camp. */
  cook() {
    this.choose(false, 'Herd')
  }

  close() {
    this.stop()
    this.closeDialog?.()
  }

  private start(pose: Pose) {
    const { x, y } = this.around.man
    this.doing = { pose, since: 0, at: { x, y } }
  }

  pitch() {
    const { around, saved } = this,
      before = saved.at
    // The old camp must not be in the way of the new one.
    delete saved.at
    const at = findPlace(around.man, (x, y) => around.free(x, y))
    if (!at) {
      if (before) saved.at = before
      around.say(
        'Hier ist kein Platz für ein Zelt. Versuch es auf einer Wiese.',
      )
      return
    }
    saved.at = at
    delete saved.burns
    Object.assign(around.man, yardOf(at), { side: 0, step: 0, air: 0 })
    around.keep()
    around.sound('pitch')
    around.say('Dein Lager steht. Essen dafür gibt es im Dorfladen.')
  }

  private strike() {
    const { around, saved } = this
    delete saved.at
    delete saved.burns
    this.stop()
    around.keep()
    around.sound('pitch')
    around.say('Zelt eingepackt.')
  }

  private light() {
    const { around, saved } = this,
      now = this.now()
    if (saved.wood < WOOD)
      return around.say(
        `Dir fehlt Feuerholz (${saved.wood} von ${WOOD}). Such unter Bäumen in der Nähe oder fäll einen mit der Axt.`,
      )
    saved.wood -= WOOD
    saved.burns = Math.max(now, saved.burns ?? 0) + BURNS
    around.keep()
    around.sound('light')
  }

  private tree() {
    const { around, saved } = this,
      { at } = saved
    // Whoever wants more has to use the axe.
    if (!at || saved.wood >= GATHERED) return undefined
    const key = `${at.x},${at.y}`
    if (this.trees.for !== key)
      this.trees = {
        for: key,
        list: around.map.world.things
          .filter(
            ([kind, x, y]) =>
              TREES.has(kind) && far(at, { x: x * M, y: y * M }) < AROUND,
          )
          .map(([, x, y]) => ({ x: x * M, y: y * M, again: 0 })),
      }
    return this.trees.list.find(
      (tree) =>
        far(tree, around.man) < REACH &&
        tree.again < this.now() &&
        !around.map.stage(tree.x / M, tree.y / M),
    )
  }

  private gather() {
    const { around, saved } = this,
      tree = this.tree()
    if (!tree) return
    tree.again = this.now() + GROWS * 1000
    saved.wood = Math.min(GATHERED, saved.wood + WOOD)
    around.keep()
    around.sound('wood')
    around.say(`Feuerholz gesammelt: ${saved.wood} von ${GATHERED} Stück.`)
  }

  private choose(fire: boolean, title?: string) {
    this.closeDialog?.()
    this.closeDialog = chooseDish(
      fire,
      this.around.game().pantry ?? {},
      (dish) => this.make(dish),
      title,
    )
  }

  /** Begins to roast or cook. */
  make(dish: Dish) {
    if (missing(dish, this.around.game().pantry).length) return
    const { roast } = recipe(dish)
    this.stop()
    this.dish = dish
    this.start(roast ? POSES.roast : POSES.cook)
    if (roast) {
      this.heat = 0
      this.held = false
      this.roast = roastPanel(recipe(dish).name, () => this.stop())
    } else this.around.sound('sizzle')
  }

  /** The food turns brown as long as it is held over the fire. */
  private turn(seconds: number) {
    const held = this.around.holding() || !!this.roast?.holding
    if (held) this.heat += seconds / recipe(this.dish!).roast!
    const state = roasted(this.heat)
    if (this.heat >= 1 || (this.held && !held && state !== 'raw'))
      return this.serve(state)
    this.held = held
    this.roast?.show(this.heat, held)
  }

  private serve(state: Roasted) {
    const { around } = this,
      dish = this.dish!,
      { name } = recipe(dish)
    useUp(dish, around.game().pantry!)
    this.stop()
    around.keep()
    if (state === 'burnt') {
      around.sound('hiss')
      around.say(`${name}: leider verbrannt!`, dishIcon(dish))
      return
    }
    around.rest(FED)
    around.dine(dish)
    around.sound('find')
    around.say(`${name}: ${PRAISE[dish] ?? 'lecker!'}`, dishIcon(dish))
  }

  private stars() {
    this.stop()
    this.closeDialog?.()
    this.closeDialog = showStars()
  }
}

const PRAISE: Partial<Record<Dish, string>> = {
  marshmallow: 'perfekt goldbraun!',
  stickBread: 'außen knusprig, innen weich!',
  hotCocoa: 'schön warm!',
  friedFish: 'frisch aus dem Mühlbach!',
}

/** What the bag says about food and wood. */
export const stores = ({ pantry = {}, camp }: Game) => ({
  foods: (Object.keys(FOODS) as (keyof typeof FOODS)[]).filter(
    (food) => pantry[food],
  ),
  wood: (camp ?? newCamp()).wood,
})
