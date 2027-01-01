import { ofYear, type SeasonName } from '../map/art'
import type { TreeKind } from '../map/foliage'
import type { Thing } from '../play/things'

/** The trees of the map that the axe can fell. */
export const FELLABLE = new Set([
  'tree',
  'spruce',
  'blossom',
  'pollard',
  'willow',
])

/** What can be planted. Messages name it by its place in the list. */
export interface Plant {
  kind: 'flower' | 'tree'
  sort: number
  name: string
}

interface Flower {
  name: string
  season: SeasonName
  shape: 'star' | 'cup' | 'bell' | 'sun'
  colour: string
  heart: string
}

/** Long names may be parted at the soft hyphen on small screens. */
export const FLOWERS: Flower[] = [
  {
    name: 'Narzisse',
    season: 'fruehling',
    shape: 'star',
    colour: '#ffe45c',
    heart: '#f29a2e',
  },
  {
    name: 'Tulpe',
    season: 'fruehling',
    shape: 'cup',
    colour: '#d9483a',
    heart: '#ef7a62',
  },
  {
    name: 'Krokus',
    season: 'fruehling',
    shape: 'cup',
    colour: '#8a5bc0',
    heart: '#b78ae0',
  },
  {
    name: 'Sonnen\u00adblume',
    season: 'sommer',
    shape: 'sun',
    colour: '#ffcb3a',
    heart: '#6b3f22',
  },
  {
    name: 'Mohn',
    season: 'sommer',
    shape: 'cup',
    colour: '#e0392c',
    heart: '#f4705c',
  },
  {
    name: 'Margerite',
    season: 'sommer',
    shape: 'star',
    colour: '#fffaf0',
    heart: '#ffc93a',
  },
  {
    name: 'Aster',
    season: 'herbst',
    shape: 'star',
    colour: '#a06ad0',
    heart: '#ffd24a',
  },
  {
    name: 'Dahlie',
    season: 'herbst',
    shape: 'sun',
    colour: '#d2476a',
    heart: '#f2a0b0',
  },
  {
    name: 'Chrysan\u00adtheme',
    season: 'herbst',
    shape: 'star',
    colour: '#f0a03a',
    heart: '#b8642a',
  },
  {
    name: 'Christ\u00adrose',
    season: 'winter',
    shape: 'star',
    colour: '#fdeef0',
    heart: '#d8d05a',
  },
  {
    name: 'Schnee\u00adglöckchen',
    season: 'winter',
    shape: 'bell',
    colour: '#ffffff',
    heart: '#7cc75a',
  },
  {
    name: 'Winter\u00adling',
    season: 'winter',
    shape: 'cup',
    colour: '#ffd92e',
    heart: '#fff08a',
  },
]

export const TREES: { name: string; look: TreeKind | 'fir' }[] = [
  { name: 'Eiche', look: 'oak' },
  { name: 'Birke', look: 'birch' },
  { name: 'Apfel\u00adbaum', look: 'fruit' },
  { name: 'Tanne', look: 'fir' },
]

/** What suits the season, and trees at any time. */
export const plantsFor = (season: SeasonName): Plant[] => [
  ...FLOWERS.flatMap(({ name, season: of }, sort) =>
    of === ofYear(season) ? [{ kind: 'flower' as const, sort, name }] : [],
  ),
  ...TREES.map(({ name }, sort) => ({ kind: 'tree' as const, sort, name })),
]

export const WORM: Thing = {
  name: 'Wurm',
  pixels: [
    '..........',
    '..........',
    '.ppp....pp',
    'pp.pp..ppp',
    'p...pppp..',
    '.....pp...',
    '..........',
  ],
}
