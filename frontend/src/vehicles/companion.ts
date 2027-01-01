import { MATERIALS, type Model, type Tones } from './model'

/** What a person behind the glass or in an open car is made of. */
const PERSON = ['skin', 'hair', 'shirt', 'helmet']
/** The same for the second person in a vehicle. */
const second = (material: string) => `${material}2`

/** What else is seen of somebody in a boat. */
const REST = ['locks', 'crown', 'jeans', 'scarf', 'shoe']

/** The colours of whoever rides along, from their clothes. */
export const secondTones = (tones: Record<string, Tones>) =>
  Object.fromEntries(
    [...PERSON, ...REST].map((one) => [
      second(one),
      tones[one] ?? MATERIALS[one],
    ]),
  )

/** So far two people move apart where one sits in the middle, in units. */
const APART = 3.2

const models = new WeakMap<Model, Model>()

/** For a model that looks different with two people in it, not only behind its windows. */
export const share = (alone: Model, both: Model) => models.set(alone, both)

/** Does the driver sit in the middle? */
function central({ length, height, at }: Model) {
  for (let x = -length / 2; x < length / 2; x += 0.5)
    for (let z = 0; z < height; z += 0.5)
      if (PERSON.includes(at(x, 0.5, z)!)) return true
  return false
}

/** A vehicle with its driver, and with somebody on the seat beside them. */
export function withCompanion(model: Model): Model {
  let both = models.get(model)
  if (both) return both
  const { at } = model,
    person = (x: number, y: number, z: number) => {
      const found = at(x, y, z)
      return found && PERSON.includes(found) ? found : undefined
    },
    beside: Model['at'] = (x, y, z) => {
      const found = y > 0 && person(x, -y, z)
      return found ? second(found) : at(x, y, z)
    },
    apart: Model['at'] = (x, y, z) => {
      const right = y > 0,
        here = at(x, y, z),
        alone = person(x, y, z)
      if (!alone && here !== 'glass' && here !== 'glint') return here
      const found =
        person(x, y + (right ? -APART : APART), z) ??
        // In the windows at the sides each is seen from their own.
        (Math.abs(y) > APART ? alone : undefined)
      return found ? (right ? second(found) : found) : alone ? 'glass' : here
    }
  both = { ...model, at: central(model) ? apart : beside }
  models.set(model, both)
  return both
}
