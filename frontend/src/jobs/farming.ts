import type { Crop, Fields, Job as Work } from '../farm/fields'
import { isCrop, isFarmland, ripens } from '../farm/fields'
import { type SeasonName, wintry } from '../map/art'
import type { Harvest } from '../farm/harvest'
import type { Plots } from '../farm/plots'
import { M } from '../map/map'
import type { Spot } from '../play/spots'
import type { KindName } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import type { Job, Trade } from './jobs'
import { distance, FAR, newId, type Village } from './places'

/** What the jobs on the fields need to know. */
export interface Farmland {
  fields: Pick<Fields, 'at' | 'open' | 'bales'>
  plots: Pick<Plots, 'ripe'>
  harvest: Pick<Harvest, 'done'>
  season(): SeasonName
  /** What the player drives. */
  driven(): Vehicle | null
  /** Can the player take this machine? */
  idle(v: Vehicle): boolean
}

interface Chore {
  work: Work | 'fetch'
  title: string
  tool: KindName
  /** Said to those who do not have the tool yet. */
  take: string
  text: string
  /** So many squares have to be worked. */
  much: number
  thanks: string
}

const CHORES = {
  plough: {
    work: 'plough',
    title: 'Acker pflügen',
    tool: 'plough',
    take: 'Häng zuerst den Pflug an.',
    text: 'Pflüge den Acker, bis genug umgedreht ist.',
    much: 12_000,
    thanks: 'Schöne gerade Furchen, danke!',
  },
  sow: {
    work: 'sow',
    title: 'Feld einsäen',
    tool: 'drill',
    take: 'Häng zuerst die Sämaschine an.',
    text: 'Säe den Acker ein. In drei Tagen ist alles reif.',
    much: 12_000,
    thanks: 'Jetzt muss es nur noch wachsen, danke!',
  },
  mow: {
    work: 'mow',
    title: 'Wiese mähen',
    tool: 'mower',
    take: 'Häng zuerst das Mähwerk an.',
    text: 'Mäh die Wiese für das Heu.',
    much: 20_000,
    thanks: 'Das gibt gutes Heu, danke!',
  },
} as const satisfies Record<string, Chore>

const REAPING: Partial<
  Record<
    KindName,
    { work: Work; crops: Crop[]; title: string; lands: string[] }
  >
> = {
  combine: {
    work: 'reap',
    crops: ['grain'],
    title: 'Getreide dreschen',
    lands: ['wheat'],
  },
  chopper: {
    work: 'chop',
    crops: ['maize', 'grain'],
    title: 'Mais häckseln',
    lands: ['maize'],
  },
  beet: {
    work: 'lift',
    crops: ['beets'],
    title: 'Rüben roden',
    lands: ['beet'],
  },
}
const REAPED = 12_000
/** So many bales are fetched for one job, if there are so many. */
const BALES = 3

/** So many places are tried. */
const TRIES = 400
/** All around a place there has to be field, so far away. */
const RING = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
  x: Math.cos((i * Math.PI) / 4) * 12 * M,
  y: Math.sin((i * Math.PI) / 4) * 12 * M,
}))

/** Work for whoever drives a tractor or a harvester. */
export function farming(village: Village, land: Farmland): Trade {
  const { map, random, vehicles } = village,
    { fields, plots, harvest } = land,
    /** The place nearest to the player of some on which everything around suits. */
    find = (from: Spot, suits: (x: number, y: number) => boolean) => {
      let best: Spot | null = null,
        most = FAR
      for (let i = 0; i < TRIES; i++) {
        const turn = random() * 2 * Math.PI,
          far = Math.sqrt(random()) * most,
          x = from.x + Math.cos(turn) * far,
          y = from.y + Math.sin(turn) * far
        if (!suits(x, y)) continue
        if (!RING.every((p) => suits(x + p.x, y + p.y))) continue
        best = { x: Math.round(x), y: Math.round(y) }
        most = far
      }
      return best
    },
    open = (x: number, y: number) =>
      x > map.left * M &&
      y > 0 &&
      x < map.right * M &&
      y < map.H * M &&
      fields.open(x, y),
    /** Where there is something to do with this tool now. */
    place: Record<keyof typeof CHORES, (from: Spot) => Spot | null> = {
      plough: (from) =>
        find(from, (x, y) => {
          const cover = map.cover(x, y)
          if (!isFarmland(cover) || !open(x, y)) return false
          const { soil } = fields.at(x, y)
          return (
            soil === 'stubble' ||
            (soil === 'none' && !ripens(cover, land.season()))
          )
        }),
      sow: (from) =>
        find(from, (x, y) => {
          const cover = map.cover(x, y)
          if (!isFarmland(cover) || !open(x, y)) return false
          const { soil } = fields.at(x, y)
          return soil === 'none' ? cover === 'furrow' : !isCrop(soil)
        }),
      mow: (from) =>
        wintry(land.season())
          ? null
          : find(
              from,
              (x, y) =>
                map.cover(x, y) === 'meadow' &&
                open(x, y) &&
                fields.at(x, y).soil === 'none',
            ),
    },
    nearest = (from: Spot, kind: KindName) =>
      vehicles
        .filter((v) => v.kind === kind && land.idle(v))
        .sort((a, b) => distance(a, from) - distance(b, from))[0] as
        Vehicle | undefined,
    hitched = () => land.driven()?.tows?.kind,
    /** A job that leads to its tool first, and then to where it is needed. */
    withTool = (
      { work, title, tool, take, text, thanks }: Omit<Chore, 'much'>,
      goal: () => Spot,
      share: () => number,
      over: () => boolean = () => false,
    ): Job => {
      const spot = { x: 0, y: 0 },
        aim = () => {
          const to =
            hitched() === tool ? goal() : (nearest(village.man, tool) ?? goal())
          spot.x = Math.round(to.x)
          spot.y = Math.round(to.y)
        }
      aim()
      let had = hitched() === tool
      return {
        id: newId(work),
        title,
        get text() {
          if (!had) return take
          const done = Math.floor(share() * 100)
          return done ? `${text} (${done} %)` : text
        },
        at: spot,
        state: () =>
          share() >= 1 ? 'done' : over() && share() < 1 ? 'gone' : 'open',
        update: () => {
          // Whoever gets out for a moment still has it.
          const has = land.driven() ? hitched() === tool : had
          if (has === had) return
          had = has
          aim()
        },
        thanks,
      }
    },
    chore = (name: keyof typeof CHORES, from: Spot): Job | null => {
      const it = CHORES[name]
      if (hitched() !== it.tool && !nearest(from, it.tool)) return null
      const goal = place[name](from)
      if (!goal) return null
      const before = harvest.done(it.work)
      return withTool(
        it,
        () => goal,
        () => (harvest.done(it.work) - before) / it.much,
      )
    },
    fetch = (from: Spot): Job | null => {
      const wanted = Math.min(BALES, fields.bales.length)
      if (!wanted) return null
      if (hitched() !== 'bales' && !nearest(from, 'bales')) return null
      const before = harvest.done('fetch'),
        got = () => harvest.done('fetch') - before
      return withTool(
        {
          work: 'fetch',
          title: 'Ballen holen',
          tool: 'bales',
          take: 'Häng zuerst den flachen Anhänger an.',
          text: 'Fahr mit dem Anhänger an die Ballen heran.',
          thanks: 'Die Ballen sind geladen. Ab damit zu einem Hof!',
        },
        () =>
          [...fields.bales].sort(
            (a, b) => distance(a, village.man) - distance(b, village.man),
          )[0] ?? from,
        () => got() / wanted,
        () => !fields.bales.length,
      )
    },
    reap = (from: Spot, kind: KindName): Job | null => {
      const it = REAPING[kind]
      if (!it) return null
      const season = land.season(),
        wild = find(from, (x, y) => {
          const cover = map.cover(x, y)
          return (
            it.lands.includes(cover) &&
            ripens(cover, season) &&
            open(x, y) &&
            fields.at(x, y).soil === 'none'
          )
        }),
        sown = plots.ripe(from, it.crops, wild ? distance(wild, from) : FAR),
        at = sown ?? wild
      if (!at) return null
      const before = harvest.done(it.work),
        share = () => (harvest.done(it.work) - before) / REAPED
      return {
        id: newId(it.work),
        title: it.title,
        get text() {
          const done = Math.floor(share() * 100),
            text = 'Ernte das reife Feld.'
          return done ? `${text} (${done} %)` : text
        },
        at,
        state: () => (share() >= 1 ? 'done' : 'open'),
        thanks: 'Eine gute Ernte, danke!',
      }
    }
  return {
    name: 'field',
    kinds: ['tractor', 'giant', 'combine', 'chopper', 'beet'],
    next(from) {
      const driven = land.driven()
      if (!driven) return null
      if (REAPING[driven.kind]) return reap(from, driven.kind)
      const all = [
          ['plough', () => chore('plough', from)],
          ['drill', () => chore('sow', from)],
          ['mower', () => chore('mow', from)],
          ['bales', () => fetch(from)],
        ] as const,
        tool = hitched(),
        fits = all.filter(([kind]) => kind === tool),
        start = Math.floor(random() * all.length)
      // What hangs behind the tractor already comes first.
      for (const [, make] of [
        ...fits,
        ...all.slice(start),
        ...all.slice(0, start),
      ]) {
        const job = make()
        if (job) return job
      }
      return null
    },
  }
}
