import { M } from '../map/map'
import type { Spot } from '../play/spots'
import { type Kind, KINDS, type Tidy } from '../tidy/tidy'
import type { Trade } from './jobs'
import { distance, newId } from './places'

/** Whoever cleans is not sent further than this as long as there is something closer. */
const AROUND = 700 * M

/** A narrow sweeper cleans up what lies or grows on the pavement. */
export const sweeping = (tidy: Parameters<typeof cleaning>[0]): Trade =>
  cleaning(tidy, undefined, {
    name: 'clean',
    kinds: ['smallSweeper'],
    of: ['litter', 'weeds'],
    how: 'Fahr langsam mit den Bürsten darüber.',
  })

/** The jobs of the city cleaning: what makes the village untidy, one kind after the other. */
export function cleaning(
  tidy: () => Pick<Tidy, 'all' | 'state' | 'about'>,
  random: () => number = Math.random,
  {
    name,
    kinds,
    of,
    how,
  }: Pick<Trade, 'name' | 'kinds'> & { of: readonly Kind[]; how?: string } = {
    name: 'clean',
    kinds: ['cleaner'],
    of: KINDS,
  },
): Trade {
  let turn = Math.floor(random() * of.length)
  return {
    name,
    kinds,
    next(from: Spot) {
      const near = tidy()
          .all.filter(({ kind }) => of.includes(kind))
          .sort((a, b) => distance(a, from) - distance(b, from)),
        close = near.filter((mess) => distance(mess, from) < AROUND)
      let mess = close.length ? undefined : near[0]
      for (let i = 0; !mess && i < of.length; i++) {
        const kind = of[turn++ % of.length]
        mess = close.find((one) => one.kind === kind)
      }
      if (!mess) return null
      const { id, x, y } = mess,
        about = tidy().about(mess.kind)
      return {
        id: newId('clean'),
        title: about.title,
        text: how ?? `Fahr mit dem Wagen hin und steig aus. ${about.how}`,
        at: { x, y },
        seated: !!how,
        thanks: 'Gute Arbeit!',
        state: () => tidy().state(id),
      }
    },
  }
}
