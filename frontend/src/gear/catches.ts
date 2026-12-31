import type { Thing } from '../play/things'

/** What can be caught, by the name it has in saved games. */
export const CATCHES = {
  trout: {
    name: 'Bachforelle',
    pixels: [
      '....bb......',
      '..BBBBBB..b.',
      '.BBrBBrBBbb.',
      'BSBBrBBrBbb.',
      'wwwwwwwwBbb.',
      '..wwwwww..b.',
      '....b.......',
    ],
  },
  minnow: {
    name: 'Elritze',
    pixels: [
      '...GG.....',
      '.ggggggg.G',
      'gSgYYYYggG',
      'wwwwwwwggG',
      '.wwwwww..G',
    ],
  },
  stickleback: {
    name: 'Stichling',
    pixels: [
      '..S.S.S...',
      '.SSSSSSS.S',
      'SLSssssSSS',
      'rrrssssSSS',
      '.rrrsss..S',
    ],
  },
  bullhead: {
    name: 'Groppe',
    pixels: [
      '..bb.bbb..',
      'bbbBbbBb.b',
      'bSbbBbbbbb',
      'bbbBbbBbbb',
      '.BBbb....b',
      '..b.......',
    ],
  },
  gudgeon: {
    name: 'Gründling',
    pixels: [
      '....SS....',
      '.SSSSSSS.S',
      'SLSbSbSbSS',
      'ssssssssSS',
      'b.sssss..S',
    ],
  },
  rudd: {
    name: 'Rotfeder',
    pixels: [
      '....rr....',
      '..SSSSS..r',
      '.SyyyyyyRr',
      'SLyyyyyyrr',
      '.wwwwwwwRr',
      '..www.r..r',
      '...r......',
    ],
  },
  perch: {
    name: 'Flussbarsch',
    pixels: [
      '...S.SSS...',
      '..GGGGGG..r',
      '.GgGgGgGGrr',
      'GLgGgGgGgr.',
      'wwgGgGgGGrr',
      '..wwwww...r',
      '...r..r....',
    ],
  },
  tench: {
    name: 'Schleie',
    pixels: [
      '.....GG.....',
      '..GGGGGG..G.',
      '.GgggggggGGG',
      'GLggggggggGG',
      'GgYYYYYggGGG',
      '..YYYYY...G.',
      '...G...G....',
    ],
  },
  carp: {
    name: 'Karpfen',
    pixels: [
      '....bbbbb....',
      '..bbbbbbbb..b',
      '.bBTBTBTBbbbb',
      'bLBBTBTBTBBb.',
      'BBTTBTBTBBbb.',
      'b.ttttttTTbbb',
      '...tttt.....b',
      '...b...b.....',
    ],
  },
  pike: {
    name: 'Hecht',
    pixels: [
      '.........GG...',
      '...GGGGGGGG..G',
      '.GGgYggYggYGGG',
      'GGLggYggYggGG.',
      'wwwggggggggGGG',
      '..wwwwwwww...G',
      '.....G...GG...',
    ],
  },
  boot: {
    name: 'Alter Stiefel',
    pixels: [
      '.bbbbb....',
      '.BBBBB....',
      '.bbbbb....',
      '.bbbbb....',
      '.bbbbbb...',
      '.bbbbbbbb.',
      'bbbbbbbbbb',
      'SSS.SSSSSS',
    ],
  },
  brimstone: { name: 'Zitronenfalter', pixels: wings('y', 'Y') },
  white: { name: 'Kohlweißling', pixels: wings('w', 's') },
  blue: { name: 'Bläuling', pixels: wings('l', 'L') },
  peacock: { name: 'Tagpfauenauge', pixels: wings('r', 'L') },
  tip: { name: 'Aurorafalter', pixels: wings('w', 'Y') },
  dragonfly: {
    name: 'Libelle',
    pixels: [
      '..ss..ss..',
      '...ss.ss..',
      '....sss...',
      'LlLlLlLll.',
      '....sss...',
      '...ss.ss..',
      '..ss..ss..',
    ],
  },
} satisfies Record<string, Thing>

export type Catch = keyof typeof CATCHES
export const isCatch = (name: string): name is Catch =>
  Object.hasOwn(CATCHES, name)

/** A butterfly with these colours of the front and back wings. */
function wings(a: string, b: string): string[] {
  return [
    'aa..b.b..aa',
    'aaaa.b.aaaa',
    'aaaaabaaaaa',
    '.aaaabaaaa.',
    '..cccbccc..',
    '.ccccbcccc.',
    '.ccc.b.ccc.',
  ].map((row) => row.replaceAll('a', a).replaceAll('c', b))
}

/** Fish of the streams, the frequent ones more than once. */
export const FISH: Catch[] = [
  'minnow',
  'minnow',
  'minnow',
  'stickleback',
  'stickleback',
  'gudgeon',
  'gudgeon',
  'bullhead',
  'bullhead',
  'trout',
  'trout',
]
/** And those of the ponds. */
export const POND_FISH: Catch[] = [
  'rudd',
  'rudd',
  'rudd',
  'perch',
  'perch',
  'tench',
  'carp',
  'carp',
  'pike',
]

export const isFish = (what: Catch) =>
  FISH.includes(what) || POND_FISH.includes(what)
