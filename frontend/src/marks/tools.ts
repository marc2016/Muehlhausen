import type { Canvas } from '../map/art'
import { AHEAD, type Saw } from '../gear/gear'
import { M, type GameMap } from '../map/map'
import { fits, type Side, type Walker } from '../map/player'
import { ACROSS, UPWARDS } from '../map/slabs'
import { MOST_WOOD, newCamp } from '../camp/camp'
import { type Game, MOST_WORMS } from '../play/game'
import { addFood } from '../play/pantry'
import type { Door } from '../play/spots'
import { picture, type Thing } from '../play/things'
import type { Effect } from '../sound/effects'
import { FELLABLE, type Plant, WORM } from './kinds'
import { HOLE, type Marks, stageAt } from './marks'
import type { Treasures } from './treasures'
import { LAID, TRUNK } from './trunk'

/** What the shovel and the axe need from the village. */
export interface Surroundings {
  map: GameMap
  man: Walker
  marks: Marks
  treasures: Treasures
  game(): Game
  keep(): void
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
  /** Can one dig here? */
  soft(x: number, y: number): boolean
  /** Does snow lie in the village? */
  snowy(): boolean
  /** The front doors of all homes. */
  doors(): readonly Door[]
  /** The neighbour behind this door comes out and says thank you. */
  thank(door: Door, words: string): void
  /** Counts a job that was done and returns what it pays. */
  worked(trade: string): number
  /** The heaps of snow close to the player. */
  heaps(): readonly { x: number; y: number }[]
  /** Lets the player choose what to plant. */
  choose(plant: (what: Plant) => void): void
}

/** What a tool does here, for its button. */
export interface Work {
  label: string
  run(): void
}

interface Tree {
  x: number
  y: number
}

const STRIKES = 4
/** Pieces of firewood in a tree. */
const LOGS = 6
/** A tree is reached from so far away, and what lies in the ground too. */
const REACH = 24
const DEEP = 22
/** So many cleared places in front of a door earn thanks. */
export const CLEARED = 4
export const YARD = 6 * M
const CELL = 64
/** Units between two pieces of a lane, and between two handfuls of grit. */
const PIECE = { scoop: 14, grit: 18 }
/** So many gritted places in front of a door are paid for. */
export const GRITTED = 3
/** So many heaps make a snowman. */
export const BALLS = 3

/** Seconds that the saw needs for a tree or a trunk. */
const THROUGH = 1
/**
 * Seconds from felling a tree until the others are told of its trunk. The server takes
 * two changes only with a pause between them, and the next tree is not through by then.
 */
const DOWN = 0.6

/** What the saw can cut. */
interface Target extends Tree {
  what: 'tree' | 'trunk'
}

/** What the shovel, the axe and the saw do. */
export class Tools {
  private readonly around: Surroundings
  private readonly random: () => number
  /** The trees of the map by the part of it in which they stand. */
  private readonly trees = new Map<string, Tree[]>()
  /** The tree that the player strikes, and how often so far. */
  private struck: { tree: string; times: number } = { tree: '', times: 0 }
  private readonly thanked = new Set<Door>()
  private readonly paid = new Set<Door>()
  /** Where the last piece of a lane was cleared. */
  private pushed: Tree | null = null
  /** What the saw is in, and for how many seconds. */
  private cut: { target: string; seconds: number } = { target: '', seconds: 0 }
  /** Has the player been told that there is nothing to saw? */
  private told = false
  /** Has something been sawn through since the button was pressed? */
  private through = false
  /** Trees that still fall, and the seconds until their trunks lie there. */
  private falling: (Tree & { left: number })[] = []

  readonly saw: Saw = {
    label: () =>
      this.target()?.what === 'trunk'
        ? 'Zersägen'
        : this.target()
          ? 'Fällen'
          : 'Sägen',
    cut: (seconds) => this.sawOn(seconds),
    release: () => {
      if (this.cut.seconds && !this.through)
        this.around.say('Halte die Taste gedrückt, bis du durch bist.')
      this.cut = { target: '', seconds: 0 }
      this.told = this.through = false
    },
  }

  constructor(around: Surroundings, random: () => number = Math.random) {
    this.around = around
    this.random = random
    for (const [kind, u, v] of around.map.world.things) {
      if (!FELLABLE.has(kind)) continue
      const x = u * M,
        y = v * M,
        key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`
      this.trees.set(key, [...(this.trees.get(key) ?? []), { x, y }])
    }
  }

  work(tool: 'axe' | 'shovel'): Work {
    return tool === 'axe' ? this.axe() : this.shovel()
  }

  /** The nearest full-grown tree that the player can reach. */
  private tree(man: Tree = this.around.man): Tree | undefined {
    const { map, marks } = this.around,
      u = Math.floor(man.x / CELL),
      v = Math.floor(man.y / CELL),
      close: Tree[] = marks
        .all()
        .filter((m) => m.kind === 'tree' && stageAt(marks.age(m)) === 'grown')
    for (let i = u - 1; i <= u + 1; i++)
      for (let j = v - 1; j <= v + 1; j++)
        for (const tree of this.trees.get(`${i},${j}`) ?? [])
          if (!map.stage(tree.x / M, tree.y / M)) close.push(tree)
    const far = (tree: Tree) => Math.hypot(tree.x - man.x, tree.y - man.y)
    return close
      .filter((tree) => far(tree) < REACH)
      .sort((a, b) => far(a) - far(b))[0]
  }

  /** What somebody at this place can saw: a tree, or else a trunk that lies there. */
  target(man: Tree = this.around.man): Target | undefined {
    const tree = this.tree(man)
    if (tree) return { ...tree, what: 'tree' }
    const { marks } = this.around,
      trunk = marks
        .all()
        .find(
          (m) =>
            m.kind === 'trunk' &&
            marks.age(m) >= LAID &&
            Math.hypot(
              man.x -
                Math.max(m.x + TRUNK.from, Math.min(m.x + TRUNK.to, man.x)),
              man.y - m.y,
            ) < REACH,
        )
    return trunk && { x: trunk.x, y: trunk.y, what: 'trunk' }
  }

  /** Has to be called for every frame. */
  update(seconds: number) {
    if (!this.falling.length) return
    for (const tree of this.falling) tree.left -= seconds
    for (const { x, y, left } of this.falling)
      if (left <= 0) this.around.marks.add('trunk', x, y)
    this.falling = this.falling.filter(({ left }) => left > 0)
  }

  private sawOn(seconds: number): boolean {
    const { around } = this,
      { man } = around,
      target = this.target()
    if (!target) {
      this.cut = { target: '', seconds: 0 }
      if (!this.told)
        around.say('Stell dich neben einen Baum, um ihn zu fällen.')
      this.told = true
      return false
    }
    this.told = true
    const { x, y, what } = target,
      key = `${what}${x},${y}`
    if (this.cut.target !== key) {
      this.cut = { target: key, seconds: 0 }
      man.side = facing(man, target)
    }
    this.cut.seconds += seconds
    if (this.cut.seconds < THROUGH) return true
    this.through = true
    this.cut = { target: '', seconds: 0 }
    if (what === 'tree') {
      this.fell(target, 'Der Stamm gibt noch einmal so viel Holz.')
      this.falling.push({ x, y, left: DOWN })
    } else {
      around.marks.add('sawdust', x, y)
      around.sound('chop')
      const more = this.pack()
      around.say(
        more
          ? `Stamm zersägt! ${more} Scheite eingepackt.`
          : 'Stamm zersägt! Deine Tasche ist aber schon voll mit Holz.',
      )
    }
    return false
  }

  /** Puts the wood of a tree into the bag and returns how much there was room for. */
  private pack(): number {
    const { around } = this,
      camp = (around.game().camp ??= newCamp()),
      before = camp.wood
    camp.wood = Math.min(MOST_WOOD, before + LOGS)
    around.keep()
    return camp.wood - before
  }

  private fell({ x, y }: Tree, then: string) {
    const { around } = this
    around.marks.add('felled', x, y)
    around.sound('timber')
    const more = this.pack()
    around.say(
      more
        ? `Baum fällt! ${more} Scheite eingepackt. ${then}`
        : 'Baum fällt! Deine Tasche ist aber schon voll mit Holz.',
    )
  }

  private axe(): Work {
    const { around } = this,
      tree = this.tree()
    if (!tree)
      return {
        label: 'Schlagen',
        run: () => {
          around.sound('swish')
          around.say('Stell dich neben einen Baum, um ihn zu fällen.')
        },
      }
    return { label: 'Fällen', run: () => this.strike(tree) }
  }

  private strike(tree: Tree) {
    const { around } = this,
      key = `${tree.x},${tree.y}`
    if (this.struck.tree !== key) this.struck = { tree: key, times: 0 }
    around.sound('chop')
    if (++this.struck.times < STRIKES) return
    this.struck = { tree: '', times: 0 }
    this.fell(tree, 'Morgen steht hier wieder ein Baum.')
  }

  private shovel(): Work {
    const { around } = this,
      { man, map, marks } = around,
      [u, v] = AHEAD[man.side],
      x = Math.round(man.x + u * 15),
      y = Math.round(man.y + v * 12),
      hole = marks.near('hole', x, y, HOLE)
    if (hole)
      return {
        label: 'Einpflanzen',
        run: () =>
          around.choose(({ kind, sort, name }) => {
            marks.add(kind, hole.x, hole.y, sort)
            around.sound('dig')
            around.say(
              `${name} gepflanzt. Morgen ${kind === 'tree' ? 'steht hier ein Baum' : 'blüht es hier'}.`,
            )
          }),
      }
    if (around.snowy() && (map.edge(1, x, y) < 0 || map.walk(x, y) < 0))
      return { label: 'Schippen', run: () => this.clear(x, y) }
    return { label: 'Graben', run: () => this.dig(x, y) }
  }

  private dig(x: number, y: number) {
    const { around } = this,
      { marks } = around
    if (
      marks.near('flower', x, y, 10) ||
      marks.near('tree', x, y, 14) ||
      !around.soft(x, y)
    ) {
      around.say('Hier kannst du nicht graben. Versuch es auf einer Wiese.')
      return
    }
    around.sound('dig')
    marks.add('hole', x, y)
    const { slot, far } = around.treasures.nearest({ x, y })
    if (far < DEEP) {
      const thing = around.treasures.dig(slot)
      around.keep()
      around.sound('find')
      return this.show(`Ein Schatz! ${thing.name} ausgegraben.`, thing)
    }
    const game = around.game(),
      worms = game.worms ?? 0,
      // Close to the water the earth is moist.
      luck = around.map.water(x, y) < 60 ? 0.8 : 0.4
    if (worms < MOST_WORMS && this.random() < luck) {
      game.worms = worms + 1
      around.keep()
      return this.show(
        `Ein Wurm! Damit beißen die Fische schneller. Du hast ${worms + 1}.`,
        WORM,
      )
    }
    around.say('Nur Erde. In das Loch kannst du etwas pflanzen.')
  }

  /** Returns whether there was snow to clear. */
  clear(x: number, y: number): boolean {
    const { around } = this,
      { marks } = around
    if (marks.near('cleared', x, y, 9)) {
      around.say('Hier ist schon geräumt.')
      return false
    }
    around.sound('scrape')
    marks.add('cleared', x, y)
    this.cocoa(x, y)
    return true
  }

  /** Whoever clears enough in front of a door is thanked. */
  private cocoa(x: number, y: number) {
    const { around } = this,
      { marks } = around
    const door = around
      .doors()
      .find((d) => !this.thanked.has(d) && Math.hypot(d.x - x, d.y - y) < YARD)
    if (!door) return
    // The server has not told of the newest one yet.
    const cleared = marks
      .all()
      .filter(
        (m) =>
          m.kind === 'cleared' &&
          Math.hypot(m.x - x, m.y - y) > 4 &&
          Math.hypot(m.x - door.x, m.y - door.y) < YARD,
      ).length
    if (cleared + 1 < CLEARED) return
    this.thanked.add(door)
    addFood(around.game(), 'cocoa')
    around.keep()
    around.sound('thanks')
    around.say('Danke fürs Schippen! Hier, ein Kakao für dich.')
    around.thank(door, 'Danke fürs Schippen!')
  }

  /** Clears or grits the ground in front of the player, piece by piece. */
  push(tool: 'scoop' | 'grit', first: boolean) {
    const { around } = this,
      { man, map, marks } = around,
      [u, v] = AHEAD[man.side],
      x = Math.round(man.x + u * 14),
      y = Math.round(man.y + v * 10),
      snow = tool === 'scoop'
    if (first) this.pushed = null
    if (!around.snowy()) {
      if (first)
        around.say(
          snow
            ? 'Hier liegt kein Schnee.'
            : 'Streuen musst du nur, wenn Schnee liegt.',
        )
      return
    }
    if (map.edge(1, x, y) >= 0 && map.walk(x, y) >= 0) {
      if (first)
        around.say(
          `Hier ${snow ? 'musst du nicht schippen' : 'musst du nicht streuen'}. Versuch es auf einem Gehweg.`,
        )
      return
    }
    const last = this.pushed
    if (last && Math.hypot(last.x - x, last.y - y) < PIECE[tool]) return
    this.pushed = { x, y }
    const kind = snow ? 'cleared' : 'grit',
      there = marks.near(kind, x, y, PIECE[tool] - 4)
    // The round place of the other shovel does not count as a lane.
    if (there && (!snow || there.sort)) return
    around.sound(snow ? 'scrape' : 'strew')
    marks.add(kind, x, y, snow ? (u ? ACROSS : UPWARDS) : 0)
    if (snow) this.cocoa(x, y)
    else this.pay(x, y)
  }

  /** Whoever grits in front of a door gets some Taler. */
  private pay(x: number, y: number) {
    const { around } = this,
      door = around
        .doors()
        .find((d) => !this.paid.has(d) && Math.hypot(d.x - x, d.y - y) < YARD)
    if (!door) return
    const gritted =
      around.marks
        .all()
        .filter(
          (m) =>
            m.kind === 'grit' &&
            Math.hypot(m.x - x, m.y - y) > 4 &&
            Math.hypot(m.x - door.x, m.y - door.y) < YARD,
        ).length + 1
    if (gritted < GRITTED) return
    this.paid.add(door)
    // There was enough before, so somebody has been paid for this door.
    if (gritted >= 2 * GRITTED) return
    const coins = around.worked('grit')
    around.say(`Danke fürs Streuen! +${coins} Taler`)
    around.thank(door, 'Danke fürs Streuen!')
  }

  /** The place for a snowman in front of the player, if there is enough snow. */
  get snowman(): Tree | null {
    const { around } = this,
      { man, map, marks } = around
    if (!around.snowy() || around.heaps().length < BALLS) return null
    // In front of the player, or beside them where that would be on the road.
    for (const [u, v] of [AHEAD[man.side], ...Object.values(AHEAD)])
      for (const far of [1, 1.6]) {
        const x = Math.round(man.x + u * 20 * far),
          y = Math.round(man.y + v * 16 * far)
        if (
          map.edge(1, x, y) > 4 &&
          fits(map, x, y) &&
          !map.openWater(x, y) &&
          !marks.near('snowman', x, y, 56)
        )
          return { x, y }
      }
    return null
  }
  build() {
    const { around, snowman } = this
    if (!snowman) return
    around.marks.add(
      'snowman',
      snowman.x,
      snowman.y,
      // One of three scarves and of three sizes
      Math.floor(this.random() * 9),
    )
    around.sound('find')
    around.say('Fertig ist der Schneemann! Er bleibt einen Tag stehen.')
  }

  private show(text: string, thing: Thing) {
    this.around.say(text, picture(thing))
  }

  /** Takes a worm for the hook, if there is one. */
  bait(): boolean {
    const game = this.around.game()
    if (!game.worms) return false
    game.worms--
    this.around.keep()
    this.around.say(
      `Ein Wurm hängt am Haken. Übrig: ${game.worms}.`,
      picture(WORM),
    )
    return true
  }
}

/** The side to which somebody turns who looks at a tree or along to a trunk. */
function facing(man: Tree, { x, y, what }: Target): Side {
  const over =
      what === 'trunk'
        ? Math.max(x + TRUNK.from, Math.min(x + TRUNK.to, man.x))
        : x,
    u = over - man.x,
    v = y - man.y
  return Math.abs(u) >= Math.abs(v) ? (u < 0 ? 1 : 2) : v < 0 ? 3 : 0
}
