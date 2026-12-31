import { dialog } from '../camp/panel'
import { copy } from '../gear/panel'
import { toyIcon } from './look'
import { type ToyKind, TOYS } from './toys'

/** Lets the player choose a duck or a boat. Returns a function that closes it. */
export function chooseToy(
  kind: ToyKind,
  chosen: number,
  take: (n: number) => void,
): () => void {
  const { find, close } = dialog(
    kind === 'duck' ? 'Welches Entchen?' : 'Welches Papierboot?',
    '<div class="camp-dishes camp-plants"></div>',
  )
  find('.camp-plants').append(
    ...TOYS.flatMap((toy, n) => {
      if (toy.kind !== kind) return []
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('aria-pressed', String(n === chosen))
      b.append(copy(toyIcon(n), 1), toy.name)
      b.onclick = () => {
        close()
        take(n)
      }
      return b
    }),
  )
  return close
}
