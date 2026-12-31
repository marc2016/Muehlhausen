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

/** What lives in the streams, the frequent ones more than once. */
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
  'boot',
]
