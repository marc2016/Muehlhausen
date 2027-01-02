import { bubble, dog, DOGS, HEART } from '../map/creatures'
import { SAID } from '../map/life'
import { M } from '../map/map'
import type { Side } from '../map/player'
import type { Door, Spot } from '../play/spots'
import { mark, picture } from '../play/things'
import { note, Pictures, PURSE } from './art'
import type { Job, Trade } from './jobs'
import { beside, distance, newId, someDoor, type Village } from './places'

/** From so far away the player reaches what they look for, and a door. */
const REACH = 26
const AT_DOOR = 24
/** The way home is not longer than this. */
const HOME = 400 * M

const open = (village: Village, spot: Spot) =>
  [-12, 0, 12].every((x) => village.free(spot.x + x, spot.y))

/** The sign above the door where the job leads. */
const sign = (pictures: Pictures, { x, y }: Spot) =>
  pictures.at('sign', mark('goal'), x, y - 34, 1e6)

/** Brings the player somewhere to pick something up, and then to a door with it. */
function bring(
  village: Village,
  from: Spot,
  texts: {
    kind: string
    title: string
    look: string
    label: string
    home(street: string): string
    thanks: string
  },
  on: {
    pick(): void
    items(
      pictures: Pictures,
      phase: 'lost' | 'found' | 'home',
      at: Spot,
      time: number,
    ): ReturnType<NonNullable<Job['items']>>
    update?(phase: 'lost' | 'found' | 'home', seconds: number, at: Spot): void
  },
): Job | null {
  const spot = beside(village, from, [4, 14], (at) => open(village, at)),
    door: Door | null = spot && someDoor(village, spot, HOME)
  if (!spot || !door) return null
  const { man } = village,
    pictures = new Pictures()
  let phase: 'lost' | 'found' | 'home' = 'lost'
  return {
    id: newId(texts.kind),
    title: texts.title,
    thanks: texts.thanks,
    get text() {
      return phase === 'lost' ? texts.look : texts.home(door.street)
    },
    get at() {
      return phase === 'lost' ? spot : door
    },
    state: () => (phase === 'home' ? 'done' : 'open'),
    update(seconds) {
      if (
        phase === 'found' &&
        village.walking() &&
        distance(man, door) < AT_DOOR
      ) {
        phase = 'home'
        village.sound('thanks')
      }
      on.update?.(phase, seconds, spot)
    },
    deed: () =>
      phase === 'lost' && distance(man, spot) < REACH
        ? {
            label: texts.label,
            run: () => {
              phase = 'found'
              on.pick()
            },
          }
        : undefined,
    items: (time) => [
      ...on.items(pictures, phase, phase === 'home' ? door : spot, time),
      ...(phase === 'found' && !village.unmarked?.()
        ? [sign(pictures, door)]
        : []),
    ],
  }
}

/** A dog that has run away and wants to go home. */
export function lostDog(village: Village, from: Spot): Job | null {
  const { man, random } = village,
    coat = DOGS[Math.floor(random() * DOGS.length)],
    draw = (pictures: Pictures, side: Side, f: number) =>
      pictures.keep(`${side}${f}`, () => dog(coat, side, f)),
    /** On the lead it keeps a little behind the player. */
    pet = { x: man.x, y: man.y, side: 0 as Side, step: 0 }
  let bark = 0
  return bring(
    village,
    from,
    {
      kind: 'dog',
      title: 'Hund entlaufen',
      look: 'Ein Hund ist weggelaufen. Such ihn und nimm ihn an die Leine.',
      label: 'Anleinen',
      home: (street) => `Bring den Hund nach Hause: ${street}.`,
      thanks: 'Der Hund ist wieder zu Hause!',
    },
    {
      pick() {
        Object.assign(pet, { x: man.x - 16, y: man.y })
        village.sound('bark')
      },
      update(phase, seconds, at) {
        bark -= seconds
        if (phase === 'lost' && bark <= 0) {
          bark = 5 + random() * 4
          village.sound('bark', Math.max(0, 1 - distance(man, at) / (28 * M)))
        }
        if (phase !== 'found') return
        const far = distance(man, pet)
        // It jumped out of the car with the player.
        if (far > 80 || !village.walking())
          Object.assign(pet, { x: man.x - 16, y: man.y + 2, step: 0 })
        else if (far > 20) {
          const way = Math.min(far - 20, 150 * seconds),
            dx = man.x - pet.x,
            dy = man.y - pet.y
          pet.x += (dx / far) * way
          pet.y += (dy / far) * way
          pet.step += way / 6
          pet.side =
            Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
        } else pet.step = 0
      },
      items(pictures, phase, at, time) {
        if (phase === 'found') {
          if (!village.walking()) return []
          const c = draw(pictures, pet.side, Math.floor(pet.step) % 4)
          return [pictures.at('dog', c, pet.x, pet.y)]
        }
        const c = draw(
            pictures,
            time % 6 < 3 ? 2 : 1,
            Math.floor(time * 5) % 2,
          ),
          x = phase === 'home' ? at.x + 14 : at.x,
          y = phase === 'home' ? at.y + 6 : at.y,
          words =
            phase === 'home' ? HEART : time % 6 < 1.4 ? 'Wuff!' : undefined
        return [
          pictures.at('dog', c, x, y),
          ...(words
            ? [pictures.at('words', bubble(words), x, y - 21, SAID)]
            : []),
        ]
      },
    },
  )
}

/** Somebody has lost their purse. */
export const lostPurse = (village: Village, from: Spot): Job | null =>
  bring(
    village,
    from,
    {
      kind: 'purse',
      title: 'Geldbörse verloren',
      look: 'Jemand hat eine Geldbörse verloren. Such sie im Gras am Straßenrand.',
      label: 'Aufheben',
      home: (street) => `Bring die Geldbörse zurück: ${street}.`,
      thanks: 'Die Geldbörse ist wieder da!',
    },
    {
      pick: () => village.sound('find'),
      items(pictures, phase, at, time) {
        if (phase !== 'lost') return []
        const up = Math.abs(Math.sin(time * 3)) * 2
        return [pictures.at('purse', picture(PURSE), at.x, at.y - up, at.y)]
      },
    },
  )

/** Someone plays music so loud that the neighbours cannot sleep. */
export function loudMusic(village: Village, from: Spot): Job | null {
  const door = someDoor(village, from)
  if (!door) return null
  const { man } = village,
    pictures = new Pictures()
  let quiet = false,
    strum = 0
  return {
    id: newId('music'),
    title: 'Zu laute Musik',
    text: `Die Nachbarn beschweren sich über laute Musik: ${door.street}. Klingel und bitte um Ruhe.`,
    at: { x: door.x, y: door.y },
    thanks: 'Jetzt ist es wieder ruhig.',
    state: () => (quiet ? 'done' : 'open'),
    update(seconds) {
      strum -= seconds
      if (quiet || strum > 0) return
      strum = 0.45
      village.sound('strum', Math.max(0, 1 - distance(man, door) / (28 * M)))
    },
    deed: () =>
      !quiet && distance(man, door) < AT_DOOR
        ? {
            label: 'Klingeln',
            run: () => {
              quiet = true
              village.sound('bell')
            },
          }
        : undefined,
    items(time) {
      if (quiet)
        return [
          pictures.at(
            'words',
            bubble('Oh, Entschuldigung!'),
            door.x,
            door.y - 30,
            SAID,
          ),
        ]
      const notes = [0, 1, 2, 3].map((n) => {
        const part = (time * 0.45 + n / 4) % 1
        return pictures.at(
          `note${n}`,
          note(n % 2 === 0),
          door.x + Math.sin(part * 7 + n * 2) * 9 + (n - 1.5) * 9,
          door.y - 22 - part * 34,
          1.5e6,
        )
      })
      return notes
    },
  }
}

/** The jobs of the police, in turn. */
export function police(village: Village): Trade {
  let turn = Math.floor(village.random() * 3)
  const list = [lostDog, loudMusic, lostPurse]
  return {
    name: 'police',
    kinds: ['police', 'policeVan'],
    next(from) {
      for (let i = 0; i < list.length; i++) {
        const job = list[turn++ % list.length](village, from)
        if (job) return job
      }
      return null
    },
  }
}
