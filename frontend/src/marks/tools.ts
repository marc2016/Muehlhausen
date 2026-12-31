import type { Canvas } from '../map/art'
import { AHEAD } from '../gear/gear'
import { M, type GameMap } from '../map/map'
import type { Walker } from '../map/player'
import { MOST_WOOD, newCamp } from '../camp/camp'
import { type Game, MOST_WORMS } from '../play/game'
import { addFood } from '../play/pantry'
import type { Door } from '../play/spots'
import { picture, type Thing } from '../play/things'
import type { Effect } from '../sound/effects'
import { FELLABLE, type Plant, WORM } from './kinds'
import { HOLE, type Marks, stageAt } from './marks'
import type { Treasures } from './treasures'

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
  winter(): boolean
  /** The front doors of all homes. */
  doors(): readonly Door[]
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

/** What the shovel and the axe do. */
export class Tools {
  private readonly around: Surroundings
  private readonly random: () => number
  /** The trees of the map by the part of it in which they stand. */
  private readonly trees = new Map<string, Tree[]>()
  /** The tree that the player strikes, and how often so far. */
  private struck: { tree: string; times: number } = { tree: '', times: 0 }
  private readonly thanked = new Set<Door>()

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
  private tree(): Tree | undefined {
    const { man, map, marks } = this.around,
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
    around.marks.add('felled', tree.x, tree.y)
    around.sound('timber')
    const camp = (around.game().camp ??= newCamp()),
      before = camp.wood
    camp.wood = Math.min(MOST_WOOD, before + LOGS)
    around.keep()
    around.say(
      camp.wood > before
        ? `Baum fällt! ${camp.wood - before} Scheite eingepackt. Morgen steht hier wieder ein Baum.`
        : 'Baum fällt! Deine Tasche ist aber schon voll mit Holz.',
    )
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
    if (around.winter() && (map.edge(1, x, y) < 0 || map.walk(x, y) < 0))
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

  private clear(x: number, y: number) {
    const { around } = this,
      { marks } = around
    if (marks.near('cleared', x, y, 9)) {
      around.say('Hier ist schon geräumt.')
      return
    }
    around.sound('scrape')
    marks.add('cleared', x, y)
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
