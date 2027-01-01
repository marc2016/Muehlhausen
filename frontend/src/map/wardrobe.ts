import { ofYear, type Look, type SeasonName, type YearSeason } from './art'

type Clothes = Partial<Look>
/** Takes away what somebody wears otherwise. */
const BARE: Clothes = { hat: undefined, scarf: undefined, apron: undefined }

/**
 * What the passers-by wear, in the order of `PEOPLE`. Skin and hair stay, so that
 * everybody can be recognised all year.
 */
const CLOTHES: Record<YearSeason, Clothes[]> = {
  fruehling: [
    { top: 'check', shirt: '#6f9a5a', hat: '#7a6a50' },
    { top: 'jacket', shirt: '#4f86c4', pants: '#4a5f8a' },
    { top: 'jacket', shirt: '#d8a02c', headgear: 'cap', hat: '#c43d30' },
    { shirt: '#8a9fb8', pants: '#5a5042' },
    { top: 'stripes', shirt: '#58a07a', scarf: '#f3a6b8' },
    { top: 'overall', shirt: '#d05a3a', pants: '#4a5f7a' },
    { bottom: 'skirt', shirt: '#c8708a', pants: '#8a78b0' },
  ],
  sommer: [
    {
      top: 'tshirt',
      shirt: '#f2ead2',
      bottom: 'shorts',
      pants: '#a08a62',
      headgear: 'straw',
      hat: '#ecc766',
      shoe: '#8a5a34',
    },
    {
      top: 'tshirt',
      shirt: '#f0785a',
      bottom: 'skirt',
      pants: '#f0785a',
      glasses: 'dark',
    },
    {
      top: 'tshirt',
      shirt: '#3fa8c8',
      bottom: 'shorts',
      pants: '#e8e0c8',
      headgear: 'cap',
      hat: '#2f6a9a',
    },
    {
      top: 'tshirt',
      shirt: '#4a9a62',
      bottom: 'shorts',
      pants: '#4a5a86',
      glasses: 'dark',
    },
    {
      top: 'tshirt',
      shirt: '#ffd24a',
      bottom: 'shorts',
      pants: '#5a86c0',
      long: undefined,
      cut: 'tail',
    },
    { top: 'tshirt', shirt: '#e8e4da', bottom: 'shorts', pants: '#6a7a4a' },
    {
      top: 'tshirt',
      shirt: '#b088d0',
      bottom: 'skirt',
      pants: '#b088d0',
      headgear: 'straw',
      hat: '#f0dca0',
    },
  ],
  herbst: [
    { top: 'coat', shirt: '#8a6a44', hat: '#5a4a38' },
    { top: 'jacket', shirt: '#a8482e', scarf: '#e8b84a', pants: '#4a4460' },
    { shirt: '#c8782c', scarf: '#6a7f3a', pants: '#4a3f3a' },
    { top: 'check', shirt: '#b03a30', headgear: 'beanie', hat: '#4a5a3a' },
    { top: 'coat', shirt: '#4f7a6a', scarf: '#f0e4c8' },
    { top: 'jacket', shirt: '#5a6a3a', hat: '#2f5a4a' },
    {
      shirt: '#94506a',
      scarf: '#d8a048',
      bottom: 'skirt',
      pants: '#6a4a3a',
      boots: '#5a3a2a',
    },
  ],
  winter: [
    {
      top: 'coat',
      shirt: '#4a5468',
      scarf: '#b03a30',
      gloves: '#3a3038',
      hat: '#3f4656',
      boots: '#4a342a',
    },
    {
      top: 'puffer',
      shirt: '#d84a5a',
      headgear: 'beanie',
      hat: '#f4f0e4',
      scarf: '#f4f0e4',
      gloves: '#f4f0e4',
      boots: '#7a5238',
    },
    {
      top: 'puffer',
      shirt: '#e8a82c',
      headgear: 'beanie',
      hat: '#2f6a8a',
      gloves: '#2f6a8a',
      boots: '#3a3a48',
    },
    {
      top: 'puffer',
      shirt: '#3f6a4a',
      headgear: 'beanie',
      hat: '#c4522e',
      gloves: '#4a3a30',
      boots: '#4a342a',
    },
    {
      top: 'coat',
      shirt: '#7a5aa8',
      headgear: 'beanie',
      hat: '#e8b84a',
      scarf: '#e8b84a',
      gloves: '#e8b84a',
      boots: '#5a3a2a',
    },
    {
      top: 'puffer',
      shirt: '#3a6a94',
      headgear: 'beanie',
      hat: '#2f5a4a',
      scarf: '#d05a3a',
      gloves: '#2f5a4a',
      boots: '#3a2a20',
    },
    {
      top: 'coat',
      shirt: '#a84a62',
      headgear: 'beanie',
      hat: '#e8dcc8',
      scarf: '#f0e4c8',
      gloves: '#6a3a4a',
      boots: '#5a3a2a',
    },
  ],
}

/** The colours of raincoats and rubber boots. */
const RAINCOATS = [
  ['#3f7a5a', '#3a3a48'],
  ['#f0c030', '#d23c34'],
  ['#e8b02c', '#3f8a4a'],
  ['#4a6a8a', '#3a3a48'],
  ['#f0c030', '#4a8ad0'],
  ['#c8503a', '#3a3a48'],
  ['#5a8ac0', '#3f6a4a'],
]

const worn = new WeakMap<Look, Map<string, Look>>()

/**
 * What number `who` of the passers-by wears. The same clothes are always the same
 * object, so that their pictures are drawn only once.
 */
export function dressed(
  body: Look,
  who: number,
  season: SeasonName,
  raincoat = false,
): Look {
  let looks = worn.get(body)
  if (!looks) worn.set(body, (looks = new Map()))
  const key = `${season}${raincoat}`
  let look = looks.get(key)
  if (look) return look
  look = { ...body, ...BARE, ...CLOTHES[ofYear(season)][who] }
  if (raincoat) {
    const [shirt, boots] = RAINCOATS[who]
    Object.assign(look, BARE, {
      top: 'rain',
      shirt,
      boots,
      headgear: 'hood',
      hat: shirt,
    })
  }
  looks.set(key, look)
  return look
}
