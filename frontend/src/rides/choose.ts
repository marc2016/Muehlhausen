import type { Sign } from '../vehicles/buses'
import { dialog } from '../camp/panel'
import type { Ask } from '../map/village'
import type { Spot } from '../vehicles/roads'

/** Adds a button for each answer, which closes the dialog first. */
function ask(
  title: string,
  question: string,
  answers: { label: string; icon: string; run(): void }[],
): () => void {
  const { find, close } = dialog(
    title,
    '<p class="ride-ask"></p><div class="camp-dishes ride-answers"></div>',
  )
  find('.ride-ask').textContent = question
  find('.ride-answers').append(
    ...answers.map(({ label, icon, run }) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.icon = icon
      b.textContent = label
      b.onclick = () => {
        close()
        run()
      }
      return b
    }),
  )
  return close
}

/** Where should the taxi or the carriage go? Returns a function that closes the question. */
export const askTaxi = (
  title: 'Taxi' | 'Kutsche',
  goal: () => void,
  around: () => void,
) =>
  ask(title, 'Wohin soll es gehen?', [
    { label: 'Ziel auf der Karte wählen', icon: 'pin', run: goal },
    { label: 'Einfach herumfahren', icon: 'wheel', run: around },
  ])

/** Where does the player want to get out of the bus? */
export const busMap = (
  sign: Sign | null,
  stops: readonly (Spot & { name: string })[],
  way: readonly Spot[],
  now: string | null,
  ride: (stop: string | null) => void,
): Ask => ({
  text: `${[sign?.line ?? 'Bus', sign?.goal].filter(Boolean).join(' ')}: Wohin?`,
  button: 'Hinfahren',
  done: (name) => ride(name),
  only: {
    search: 'Haltestelle',
    places: stops.map(({ name, x, y }) => ({ kind: 'bus', name, x, y })),
    way,
    chosen: now,
  },
  otherwise: { label: 'Ohne Ziel', icon: 'bus', run: () => ride(null) },
})
