import type { Sign } from '../vehicles/buses'
import { dialog } from '../camp/panel'

/** Adds a button for each answer, which closes the dialog first. */
function ask(
  title: string,
  question: string,
  answers: { label: string; icon: string; run(): void; chosen?: boolean }[],
): () => void {
  const { find, close } = dialog(
    title,
    '<p class="ride-ask"></p><div class="camp-dishes ride-answers"></div>',
  )
  find('.ride-ask').textContent = question
  find('.ride-answers').append(
    ...answers.map(({ label, icon, run, chosen }) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.icon = icon
      b.textContent = label
      if (chosen) b.setAttribute('aria-pressed', 'true')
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
export const askBus = (
  sign: Sign | null,
  stops: readonly string[],
  now: string | null,
  ride: (stop: string | null) => void,
) =>
  ask(
    sign?.line ?? 'Bus',
    `${sign?.goal ? `Der Bus fährt ${sign.goal}. ` : ''}Wo möchtest du aussteigen?`,
    [
      { label: 'Einfach mitfahren', icon: 'bus', run: () => ride(null) },
      ...stops.map((stop) => ({
        label: stop,
        icon: 'pin',
        chosen: stop === now,
        run: () => ride(stop),
      })),
    ],
  )
