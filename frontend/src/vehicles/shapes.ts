import { GAITS, type Team, teamHorse } from './carriage'
import { type Kind, type KindName, KINDS } from './kinds'
import type { Model } from './model'

/** What a vehicle looks like on a trailer; a boat shows its keel there. */
function aboard(kind: KindName, frozen: boolean): Model {
  const { empty, boat }: Kind = KINDS[kind]
  return boat ? (frozen ? boat.covered : boat.dry) : empty
}

const decks = new Map<string, Model>()

/** A trailer with these vehicles on it, always the same model. */
export function deckWith(
  trailer: KindName,
  riders: { kind: KindName; slot: number }[],
  open: boolean,
  frozen: boolean,
): Model {
  const { deck, empty }: Kind = KINDS[trailer]
  if (!riders.length && !open) return empty
  const key = `${trailer},${open},${frozen},${riders.map(({ kind, slot }) => kind + slot).join()}`
  let model = decks.get(key)
  if (!model)
    decks.set(
      key,
      (model = deck!(
        riders.map(({ kind, slot }) => ({
          shape: aboard(kind, frozen),
          slot,
          own: (KINDS[kind] as Kind).colours[0],
        })),
        open,
      )),
    )
  return model
}

/** The boats that are on their trailers when the game starts, see `harbour.ts`. */
const ASHORE: Partial<Record<KindName, KindName>> = {
  smallBoatTrailer: 'dinghy',
  largeBoatTrailer: 'motorboat',
}

/** What vehicles of a kind look like that are parked when the game starts. */
export function standing(name: KindName): Model[] {
  const { empty, pushed }: Kind = KINDS[name],
    boat = ASHORE[name]
  return [
    empty,
    ...(pushed ? [pushed.bare] : []),
    ...(boat ? [deckWith(name, [{ kind: boat, slot: 0 }], false, false)] : []),
  ]
}

/** What vehicles of a kind look like while somebody drives them, and the horses in front. */
export function moving(name: KindName): Model[] {
  const { driven, team }: Kind = KINDS[name]
  return [...driven.slice(0, 1), ...(team ? horses(team) : [])]
}

const horses = (team: Team) =>
  [...new Set(team.coats.flat())].flatMap((coat) =>
    Array.from({ length: GAITS + 1 }, (_, stride) => teamHorse(coat, stride)),
  )

/**
 * The models of a kind of vehicle that are the same in every game, always in the
 * same order: the game and its helper tell each other which one they mean by the
 * place in this list. What depends on a load is not among them.
 */
export function shapes(name: KindName): Model[] {
  const kind: Kind = KINDS[name],
    { team } = kind,
    found = new Set<Model>(),
    add = (model?: Model) => {
      if (model) found.add(model)
    }
  standing(name).forEach(add)
  kind.driven.forEach(add)
  kind.jump?.forEach(add)
  add(kind.up)
  add(kind.rest)
  add(kind.snow?.model)
  add(kind.boat?.stored)
  add(kind.coupled)
  if (team) {
    add(team.coached)
    add(team.pole.model)
    for (const sled of team.sled ? Object.values(team.sled) : []) add(sled)
    horses(team).forEach(add)
  }
  return [...found]
}
