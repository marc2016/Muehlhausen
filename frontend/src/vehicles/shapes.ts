import { GAITS, teamHorse } from './carriage'
import { type Kind, type KindName, KINDS } from './kinds'
import type { Model } from './model'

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
      if (!model || found.has(model)) return
      found.add(model)
      for (const one of [model.figure, model.guest]) {
        add(one?.model)
        add(one?.child)
      }
    }
  add(kind.empty)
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
    for (const coat of new Set(team.coats.flat()))
      for (let stride = 0; stride <= GAITS; stride++)
        add(teamHorse(coat, stride))
  }
  return [...found]
}
