import { type Look } from '../map/art'
import type { Lamp } from '../map/darkness'
import type { Item } from '../map/map'
import type { Walker } from '../map/player'
import {
  FLAMES,
  firePart,
  guitarPart,
  kegPart,
  kettlePart,
  logPart,
  notePart,
  type Part,
  sleepPart,
  steamPart,
  stickPart,
  tablePart,
  tentPart,
} from './art'
import {
  atFire,
  atStove,
  atTent,
  type Camp,
  COLOURS,
  FIRE,
  KEG,
  lampsOf,
  LOGS,
  type Pose,
  POSES,
  TABLE,
} from './camp'
import type { Roasted } from './dishes'

/** Somebody who may do something at a camp. */
export interface Camper {
  man: Walker
  look: Look
  pose?: Pose
  /** How their food over the fire looks. */
  food?: Roasted
}

const TALL = [50, 44, 88]
/** What floats above tents and figures is in front of all that stands around. */
const ABOVE = 1.5e6

/** The camps and what is done there, as pictures for the scene. */
export class CampView {
  /** The identity of each picture, by its name. */
  private readonly ids = new Map<string, object>()

  /** `campers` and `camps` go by the number of the player; this one has none. */
  items(
    camps: ReadonlyMap<string, Camp>,
    campers: ReadonlyMap<string, Camper>,
    time: number,
  ): Item[] {
    const items: Item[] = [],
      used = new Set<string>(),
      add = (
        name: string,
        { c, x, y }: Part,
        at: Camp['x'],
        foot: number,
        base = foot,
      ) => {
        used.add(name)
        let id = this.ids.get(name)
        if (!id) this.ids.set(name, (id = {}))
        items.push({ id, c, x: at - x, y: foot - y, base })
      },
      doing = (camp: Camp, pose: Pose, at: typeof atTent) =>
        [...campers.values()].some(
          (one) => one.pose === pose && at(camp, one.man),
        )
    for (const [who, camp] of camps) {
      const { x, y, tent, colour } = camp,
        asleep = doing(camp, POSES.sleep, atTent),
        cooking = doing(camp, POSES.cook, atStove)
      add(`${who}tent`, tentPart(tent, COLOURS[colour], asleep), x, y)
      add(
        `${who}fire`,
        firePart(camp.fire ? Math.floor(time * 8) % FLAMES : null),
        x + FIRE.x,
        y + FIRE.y,
      )
      if (camp.fire && doing(camp, POSES.brew, atFire)) {
        const foot = y + FIRE.y
        add(
          `${who}kettle`,
          kettlePart(Math.floor(time * 2) % 4),
          x,
          foot,
          foot + 0.1,
        )
        add(
          `${who}brewing`,
          steamPart(Math.floor(time * 6) % 9),
          x,
          foot - 24,
          foot + 0.2,
        )
      }
      if (camp.keg) add(`${who}keg`, kegPart(), x + KEG.x, y + KEG.y)
      LOGS.forEach((log, n) =>
        add(`${who}log${n}`, logPart(), x + log.x, y + log.y),
      )
      add(
        `${who}table`,
        tablePart(cooking, camp.bare),
        x + TABLE.x,
        y + TABLE.y,
      )
      if (cooking)
        add(
          `${who}steam`,
          steamPart(Math.floor(time * 6) % 9),
          x + TABLE.x - 2,
          y + TABLE.y - 33,
          y + TABLE.y + 0.1,
        )
      if (asleep)
        for (let n = 0; n < 3; n++) {
          const part = (time / 3 + n / 3) % 1
          add(
            `${who}z${n}`,
            sleepPart(Math.floor(part * 3)),
            x + 14 + part * 18 + Math.sin(part * 9) * 2,
            y - TALL[tent] - part * 24 + 8,
            ABOVE,
          )
        }
    }
    for (const [who, { man, look, pose, food = 'golden' }] of campers) {
      if (pose === POSES.roast) {
        const fire = nearestFire(camps.values(), man)
        if (fire) {
          const side = fire.x - man.x,
            long = Math.max(14, Math.min(34, Math.abs(side) - 14))
          add(
            `${who}stick`,
            stickPart(
              look,
              (side < 0 ? -1 : 1) * Math.round(long / 2) * 2,
              food,
            ),
            man.x,
            man.y,
            man.y + 0.1,
          )
        }
      }
      if (pose === POSES.guitar) {
        add(`${who}guitar`, guitarPart(look), man.x, man.y, man.y + 0.1)
        for (let n = 0; n < 2; n++) {
          const part = (time / 2 + n / 2) % 1
          add(
            `${who}note${n}`,
            notePart(),
            man.x + 12 + Math.sin(part * 7 + n) * 5,
            man.y - 20 - part * 22,
            ABOVE,
          )
        }
      }
    }
    for (const name of this.ids.keys())
      if (!used.has(name)) this.ids.delete(name)
    return items
  }

  lamps(
    camps: ReadonlyMap<string, Camp>,
    campers: ReadonlyMap<string, Camper>,
    time: number,
  ): Lamp[] {
    const asleep = [...campers.values()].filter((c) => c.pose === POSES.sleep)
    return [...camps.values()].flatMap((camp) =>
      lampsOf(
        camp,
        asleep.some(({ man }) => atTent(camp, man)),
        time,
      ),
    )
  }
}

function nearestFire(camps: Iterable<Camp>, man: Walker) {
  let best: { x: number; y: number } | undefined,
    least = 80
  for (const camp of camps) {
    const at = { x: camp.x + FIRE.x, y: camp.y + FIRE.y },
      far = Math.hypot(at.x - man.x, at.y - man.y)
    if (far < least) [best, least] = [at, far]
  }
  return best
}
