import { ofYear, type Look, type SeasonName } from './art'

/** Invented children, who are out in the village by day. */
export const CHILDREN: Look[] = [
  {
    child: true,
    skin: '#f6cba6',
    hair: '#d9b25a',
    hl: '#f2d68a',
    shirt: '#e888a8',
    pants: '#5a78b8',
    shoe: '#e8e4da',
    cut: 'plaits',
  },
  {
    child: true,
    skin: '#f0b48a',
    hair: '#b8481f',
    hl: '#e07a3c',
    shirt: '#3f8f6b',
    pants: '#4a5f7a',
    shoe: '#b03a2a',
    mark: 'freckles',
    cut: 'spikes',
  },
  {
    child: true,
    skin: '#8a5a3a',
    hair: '#241a1c',
    hl: '#4a3a3c',
    shirt: '#ffd24a',
    pants: '#6a4a9a',
    shoe: '#e8e4da',
    cut: 'buns',
  },
  {
    child: true,
    skin: '#c98a5e',
    hair: '#2f2320',
    hl: '#5a4238',
    shirt: '#3aa6a6',
    pants: '#6b4a32',
    shoe: '#3a5a9a',
  },
  {
    child: true,
    skin: '#f2b88c',
    hair: '#6e4630',
    hl: '#9a6a48',
    shirt: '#e8872e',
    pants: '#3a4a6a',
    shoe: '#4a7a4a',
    cut: 'bob',
    glasses: 'round',
  },
]

export type Clothes = Partial<Look>
const BRIGHT = ['#e888a8', '#4a9a62', '#8a5bb0', '#e0563f', '#3a7ad8'],
  SECOND = ['#ffd24a', '#e8872e', '#6fc0b0', '#ffd24a', '#e0563f']

/** What child number `who` wears besides its own things. */
export function clothes(who: number, season: SeasonName): Clothes {
  const shirt = BRIGHT[who],
    hat = SECOND[who],
    skirt = who === 0 || who === 2
  switch (ofYear(season)) {
    case 'winter':
      return {
        top: 'puffer',
        shirt,
        headgear: 'beanie',
        hat,
        scarf: hat,
        gloves: hat,
        boots: ['#6a4a9a', '#3a3a48', '#c85a8a', '#4a342a', '#3a5a9a'][who],
      }
    case 'sommer':
      return {
        top: 'tshirt',
        bottom: skirt ? 'skirt' : 'shorts',
        ...(who % 2 && { headgear: 'cap', hat }),
      }
    case 'fruehling':
      return who === 4 ? { top: 'overall' } : { top: 'stripes' }
    case 'herbst':
      return { top: 'jacket', shirt, scarf: hat }
  }
}

/** Yellow ones, so that everybody sees them. */
export const RAIN: Clothes = {
  top: 'rain',
  shirt: '#f0c030',
  headgear: 'hood',
  hat: '#f0c030',
  scarf: undefined,
}
const BOOTS = ['#d23c34', '#3f8a4a', '#4a8ad0', '#3a5a9a', '#d23c34']

const worn = new Map<string, Look>()

/** The same clothes are always the same object, so that they are drawn only once. */
export function childDressed(
  who: number,
  season: SeasonName,
  raincoat = false,
): Look {
  const key = `${who}${season}${raincoat}`
  let look = worn.get(key)
  if (!look) {
    look = { ...CHILDREN[who], ...clothes(who, season) }
    if (raincoat) Object.assign(look, RAIN, { boots: BOOTS[who] })
    worn.set(key, look)
  }
  return look
}
