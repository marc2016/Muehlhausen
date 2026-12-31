import { dialog } from '../camp/panel'
import { copy } from '../gear/panel'
import type { SeasonName } from '../map/art'
import { type Plant, plantsFor } from './kinds'
import { flower, plantedTree } from './look'

/** Lets the player choose what to plant. Returns a function that closes it. */
export function choosePlant(
  season: SeasonName,
  plant: (what: Plant) => void,
): () => void {
  const { find, close } = dialog(
    'Einpflanzen',
    '<div class="camp-dishes camp-plants"></div>',
    true,
  )
  find('.camp-plants').append(
    ...plantsFor(season).map((what) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.append(
        what.kind === 'flower'
          ? copy(flower(what.sort, 'grown'), 0.75)
          : copy(plantedTree(what.sort, 'young', season, 1), 0.5),
        what.name,
      )
      b.onclick = () => {
        close()
        plant(what)
      }
      return b
    }),
  )
  return close
}
