import { hash, type Look, ofYear, type SeasonName } from '../map/art'
import { clothes, RAIN } from '../map/children'
import { Creature } from '../map/creatures'
import { type GameMap, M } from '../map/map'
import type { Walker } from '../map/player'
import { pose } from '../map/poses'
import { doorsOf } from '../map/houses'
import { CARERS, comesAt, PUPILS, SIZE, stays, TEACHERS } from './people'
import {
  has,
  LESSONS,
  type Now,
  nowAt,
  pupilAt,
  schoolDay,
  teacherAt,
} from './times'

/** So far from the view they are still there, in units. */
const AWAKE = 320
/** When the last ones are fetched, in minutes. */
const FETCHED = 16 * 60
/** So long somebody is on the way before the school, in minutes. */
const WALK = 0.5

export type Point = [x: number, y: number]
export type Area = [x0: number, y0: number, x1: number, y1: number]

/** The yard and the sand with the climbing frames, in metres. */
const YARD: Area = [139, 700, 173, 721],
  SAND: Area = [161, 732, 189, 748]
/** Does this place, in metres, lie on the playground of the school? */
export const atSchool = (x: number, y: number) =>
  x > SAND[0] && x < SAND[2] && y > SAND[1] && y < SAND[3]
/** The corner that leads from one to the other. */
const CORNER: Point = [158.5, 727]
/** The gate to the street. */
const GATE: Point = [134, 704.5]

const WORDS = ['Fang mich!', 'Du bis!', 'Wer spielt mit?', 'Hab dich!', 'Juhu!']
const WATCH = ['Langsam, bitte!', 'Alles gut?', 'Jacke zu, es is kalt!']
const HOME = ['Tschüss!', 'Bis morgen!', 'Endlich frei!']
const COMING = ['Morgen!', 'Warte auf mich!']

const dressed = new Map<string, Look>()
/** With what somebody of the school wears outside. */
export function outdoors(
  look: Look,
  id: number,
  season: SeasonName,
  rain: boolean,
) {
  const key = `${id}${season}${rain}`
  let out = dressed.get(key)
  if (!out) {
    const cold = ofYear(season) === 'winter'
    out = {
      ...look,
      ...(look.child
        ? { ...clothes(id % 5, season), shirt: look.shirt, ...(rain && RAIN) }
        : cold
          ? { top: 'puffer', scarf: '#d9483a' }
          : ofYear(season) === 'herbst'
            ? { top: 'jacket' }
            : {}),
    }
    dressed.set(key, out)
  }
  return out
}

/** What somebody does in the break. */
export type Game = 'tag' | 'ball' | 'hop' | 'talk' | 'watch' | 'way'

export class Outside extends Creature {
  readonly id: number
  readonly worn: Look
  game: Game
  private readonly area: Area
  /** The points on the way to the area or away from it. */
  way: Point[]
  private goal: Point | null = null
  private rest = 0
  private time: number
  private readonly child: boolean
  /** It walks back to the door. */
  called = false
  hop = 0

  constructor(
    map: GameMap,
    random: () => number,
    id: number,
    look: Look,
    game: Game,
    area: Area,
    at: Point,
    way: Point[],
  ) {
    super(map, random, at[0] * M, at[1] * M)
    this.id = id
    this.worn = look
    this.child = !!look.child
    this.game = game
    this.area = area
    this.way = way
    this.time = random() * 20
  }

  override get height() {
    return this.hop
  }
  look() {
    return `school${this.id}${this.worn.top ?? ''}${this.worn.headgear ?? ''}${this.side}${this.frame}`
  }
  draw() {
    return pose(this.worn, this.side, this.frame)
  }

  private go([x, y]: Point, pace: number, seconds: number, free = false) {
    const dx = x * M - this.x,
      dy = y * M - this.y,
      far = Math.hypot(dx, dy),
      step = Math.min(far, pace * seconds)
    if (far < 1) return true
    const nx = this.x + (dx / far) * step,
      ny = this.y + (dy / far) * step
    if (!free && !this.allowed(nx, ny) && this.allowed(this.x, this.y)) {
      this.goal = null
      return false
    }
    this.x = nx
    this.y = ny
    this.turn(dx, dy)
    this.step += step / 9
    return false
  }

  private somewhere(near = Infinity): Point {
    const [x0, y0, x1, y1] = this.area
    for (let i = 0; i < 8; i++) {
      const x = x0 + this.random() * (x1 - x0),
        y = y0 + this.random() * (y1 - y0)
      if (
        this.allowed(x * M, y * M) &&
        Math.hypot(x - this.x / M, y - this.y / M) < near
      )
        return [x, y]
    }
    return [this.x / M, this.y / M]
  }
  /** Starts where it plays and not at the door. */
  spread() {
    this.way = []
    const [x, y] = this.somewhere()
    this.x = x * M
    this.y = y * M
  }

  protected live(seconds: number, man: Walker) {
    this.time += seconds
    this.hop = 0
    if (this.way.length) {
      const pace = this.child ? 46 + (this.id % 5) * 5 : 38
      if (this.go(this.way[0], pace, seconds, true)) this.way.shift()
      if (!this.way.length && (this.called || this.game === 'way'))
        this.gone = true
      return
    }
    if (this.distance(man) < 26 && !this.words && this.random() < seconds * 0.8)
      this.say(this.game === 'watch' ? WATCH[this.id % 2] : 'Hallo!', 2.5)
    switch (this.game) {
      case 'tag':
        // They dash from place to place and catch their breath.
        if (this.rest > 0) {
          this.rest -= seconds
          this.step = 0
          return
        }
        this.goal ??= this.somewhere(14)
        if (this.go(this.goal, 72, seconds)) {
          this.goal = null
          if (this.random() < 0.3) this.rest = 0.6 + this.random() * 1.6
          if (this.random() < 0.06)
            this.say(WORDS[Math.floor(this.random() * WORDS.length)], 2)
        }
        return
      case 'hop': {
        const beat = (this.time * 1.6) % 1
        this.hop = Math.sin(beat * Math.PI) * 6
        this.step = beat > 0.15 && beat < 0.85 ? 1 : 0
        if (this.rest <= 0) {
          this.side = ((this.side + 1) % 4) as typeof this.side
          this.rest = 2 + this.random() * 3
        }
        this.rest -= seconds
        return
      }
      case 'watch':
      case 'talk':
        if (this.rest > 0) {
          this.rest -= seconds
          this.step = 0
          return
        }
        this.goal ??= this.somewhere(this.game === 'watch' ? 12 : 4)
        if (this.go(this.goal, 30, seconds)) {
          this.goal = null
          this.rest = 3 + this.random() * 6
          this.side = this.random() < 0.5 ? 0 : this.random() < 0.5 ? 1 : 2
          if (this.game === 'watch' && this.random() < 0.15)
            this.say(WATCH[ofYear(this.map.season) === 'winter' ? 2 : 0], 2.5)
        }
    }
  }
}

export interface View {
  x: number
  y: number
  w: number
  h: number
}

/** The pupils whom one sees before the school: in the breaks, in the morning and on the way home. */
export class SchoolYard {
  /** All who are outside now. */
  out: Creature[] = []
  private readonly map: GameMap
  private readonly random: () => number
  /** The entrance, in metres. */
  private readonly door: Point | null
  private readonly there = new Map<string, Outside>()
  private was = ''
  /** Who has already come or gone today. */
  private readonly seen = new Set<string>()
  private today = 0

  constructor(map: GameMap, random: () => number = Math.random) {
    this.map = map
    this.random = random
    const house = map.world.buildings.find((b) => b.look === 'school' && b.door)
    this.door = house
      ? [house.x + doorsOf(house)[0] / M, house.y + house.h + 0.4]
      : null
  }

  update(seconds: number, clock: Date, rain: boolean, view: View) {
    const { door } = this
    if (!door) return
    const x = door[0] * M,
      y = door[1] * M,
      near =
        x > view.x - AWAKE - 200 &&
        x < view.x + view.w + AWAKE + 200 &&
        y > view.y - AWAKE - 300 &&
        y < view.y + view.h + AWAKE
    if (!near) {
      this.there.clear()
      this.out = []
      this.was = ''
      return
    }
    const now = nowAt(clock),
      bell = now.phase + now.lesson,
      // Who comes along in the middle of a break finds all at play.
      fresh = !this.was || seconds > 5
    this.was = bell
    const wanted = this.playing(now, rain)
    for (const [key, one] of this.there) {
      if (one.gone) this.there.delete(key)
      else if (one.game !== 'way' && !wanted.has(key) && !one.called) {
        // The bell has rung.
        one.called = true
        one.way = [
          ...(one.y > 724 * M ? [CORNER, [158.5, 721] as Point] : []),
          door,
        ]
      }
    }
    for (const [key, { id, look, game, area }] of wanted) {
      if (this.there.has(key)) continue
      const one = new Outside(
        this.map,
        this.random,
        id,
        outdoors(look, id, this.map.season, rain),
        game,
        area,
        door,
        [],
      )
      if (fresh) one.spread()
      else {
        const [x0, y0, x1, y1] = area,
          u = x0 + this.random() * (x1 - x0),
          v = y0 + this.random() * (y1 - y0)
        // They do not all come through the door at once.
        one.way = [
          [door[0], door[1] + 0.1 + this.random() * 1.5],
          ...(area === SAND ? [[158.5, 721] as Point, CORNER] : []),
          [u, v],
        ]
        one.y -= this.random() * 1.2
      }
      this.there.set(key, one)
    }
    this.onTheWay(now, clock, rain, door)
    this.out = [...this.there.values()]
  }

  private playing(now: Now, rain: boolean) {
    const all = new Map<
      string,
      { id: number; look: Look; game: Game; area: Area }
    >()
    if (rain || (now.phase !== 'break' && now.phase !== 'play')) return all
    const games: Game[] = ['tag', 'tag', 'talk', 'hop', 'tag', 'talk', 'tag']
    PUPILS.forEach((look, id) => {
      const group = Math.floor(id / SIZE),
        stay = stays(id),
        at = pupilAt(group, stay, now, rain)
      // In the afternoon every second one is outside, as in schoolday.ts.
      if (at === 'yard' || (now.phase === 'play' && at === 'care' && id % 2))
        all.set(`${id}`, {
          id,
          look,
          game: games[id % games.length],
          area: id % 3 === 2 ? SAND : YARD,
        })
    })
    TEACHERS.forEach((look, group) => {
      if (teacherAt(group, now, rain) === 'yard')
        all.set(`t${group}`, {
          id: 200 + group,
          look,
          game: 'watch',
          area: group ? SAND : YARD,
        })
    })
    if (now.phase === 'play')
      all.set('carer', { id: 222, look: CARERS[1], game: 'watch', area: SAND })
    return all
  }

  /** Who comes to school or goes home at this minute. */
  private onTheWay(now: Now, clock: Date, rain: boolean, door: Point) {
    if (!schoolDay(clock)) return
    const { minute, day } = now,
      today = Math.floor(+clock / 864e5)
    if (today !== this.today) this.seen.clear()
    this.today = today
    PUPILS.forEach((look, id) => {
      const group = Math.floor(id / SIZE),
        comes = comesAt(id),
        last = LESSONS.findLastIndex((_, lesson) =>
          has(group, { ...now, lesson, day }),
        ),
        leaves =
          (stays(id) ? FETCHED : LESSONS[last][1]) + hash(id, 21, 985) * 2.5,
        morning = minute > comes - WALK && minute < comes,
        home = minute > leaves && minute < leaves + WALK
      if (!morning && !home) return
      const key = `${morning ? 'm' : 'h'}${id}`
      if (this.seen.has(key)) return
      this.seen.add(key)
      const far: Point = [134, hash(id, 22, 985) < 0.5 ? 672 : 756],
        worn = outdoors(look, id, this.map.season, rain),
        one = new Outside(
          this.map,
          this.random,
          id,
          worn,
          'way',
          YARD,
          morning ? far : door,
          morning
            ? [GATE, [140, 704.5], [door[0], door[1] + 3], door]
            : [[door[0], door[1] + 3], [140, 704.5], GATE, far],
        )
      if (hash(id, 23, 985) < 0.3) one.say((morning ? COMING : HOME)[id % 2], 3)
      this.there.set(key, one)
    })
  }
}
