import { type Canvas, mk, outline, R } from '../map/art'

/** Something small: how it is called and its pixels, one letter per colour. */
export interface Thing {
  name: string
  pixels: string[]
}

const COLOURS: Record<string, string> = {
  g: '#5fae45',
  G: '#3c7a34',
  w: '#fff8ea',
  s: '#c3c9d2',
  S: '#8a92a0',
  b: '#8a5230',
  B: '#c98f58',
  y: '#ffd24a',
  Y: '#c9942a',
  r: '#d9483a',
  l: '#5a9be0',
  L: '#2f62a8',
  p: '#e88ab4',
  P: '#c9608f',
  W: '#e2d6c0',
  R: '#9c2c26',
  o: '#f08a3c',
  t: '#e8c890',
  T: '#cda66a',
  n: '#5a3420',
  k: '#3a2f36',
}

export const FINDS: Thing[] = [
  {
    name: 'Kleeblatt',
    pixels: [
      '..gg.gg...',
      '.gggGggg..',
      '.ggGGGgg..',
      '..gGGGg...',
      '.ggGGGgg..',
      '.gggGggg..',
      '..gg.gg...',
      '.....G....',
      '......G...',
    ],
  },
  {
    name: 'Feder',
    pixels: [
      '.......ll.',
      '.....lllL.',
      '....llwLl.',
      '...llwLl..',
      '..llwLll..',
      '..lwLll...',
      '..wLl.....',
      '.w........',
      'w.........',
    ],
  },
  {
    name: 'Eichel',
    pixels: [
      '....b.....',
      '...bb.....',
      '.bbbbbb...',
      'bBbBbBbb..',
      'bbbbbbbb..',
      '.YyyYYY...',
      '.YyyYYY...',
      '..YyYY....',
      '...YY.....',
    ],
  },
  {
    name: 'Schneckenhaus',
    pixels: [
      '..BBBB....',
      '.BbbbbB...',
      'BbBBBBbB..',
      'BbBbbBbB..',
      'BbBwBBbB..',
      'BbbbbbBB..',
      '.BBBBBBBww',
      '..wwwwwww.',
    ],
  },
  {
    name: 'Hufeisen',
    pixels: [
      '..sssss...',
      '.sSSSSSs..',
      'sSS...SSs.',
      'sS.....Ss.',
      'sS.....Ss.',
      'sSS...SSs.',
      '.sS...Ss..',
      '.sS...Ss..',
      '.SS...SS..',
    ],
  },
  {
    name: 'Alte Münze',
    pixels: [
      '..yyyy....',
      '.yYYYYy...',
      'yYyyyyYy..',
      'yYyYYyYy..',
      'yYyYyyYy..',
      'yYyyyyYy..',
      '.yYYYYy...',
      '..YYYY....',
    ],
  },
  {
    name: 'Murmel',
    pixels: [
      '..llll....',
      '.lwwlll...',
      'lwwlllrL..',
      'lwlllrrL..',
      'llllrrLL..',
      'lllrrLLL..',
      '.lrLLLL...',
      '..LLLL....',
    ],
  },
  {
    name: 'Alter Schlüssel',
    pixels: [
      '.YYY......',
      'Yy.yY.....',
      'Y...Y.....',
      'Yy.yY.....',
      '.YYYy.....',
      '....Yy....',
      '.....Yy...',
      '....YYYy..',
      '......YYy.',
    ],
  },
]

const GIFTS: Record<string, Thing> = {
  parcel: {
    name: 'Paket',
    pixels: [
      'BBBBwwBBBB',
      'BBBBwwBBBB',
      'bbbbwwbbbb',
      'BBBBwwBBBB',
      'BBBBwwBBBB',
      'BBBBwwBBBB',
      'BBBBwwBBBB',
      'bbbbwwbbbb',
    ],
  },
  bread: {
    name: 'Brot',
    pixels: [
      '..BBBBBB..',
      '.BBwBBwBB.',
      'BBwBBwBBBB',
      'BwBBwBBwBB',
      'bBBBBBBBBb',
      'bbbbbbbbbb',
      '.bbbbbbbb.',
    ],
  },
  letter: {
    name: 'Brief',
    pixels: [
      'wwwwwwwwww',
      'wSwwwwwwSw',
      'wwSwwwwSww',
      'wwwSwwSwww',
      'wwwwrrwwww',
      'wwwwrrwwww',
      'wwwwwwwwww',
    ],
  },
  flowers: {
    name: 'Blumenstrauß',
    pixels: [
      '..p..y.r..',
      '.ppyyyrrr.',
      '..pgyrgr..',
      '.r.gggg.p.',
      'rrrggggppp',
      '.r..gg..p.',
      '....ww....',
      '....gg....',
      '....gg....',
    ],
  },
}

/** Who asks, for what, and who gets it. Nobody of them is real. */
export interface Story {
  giver: string
  asks: string
  gift: Thing
  receiver: string
  thanks: string
}

const { parcel, bread, letter, flowers } = GIFTS
export const STORIES: Story[] = [
  {
    giver: 'Oma Hilde',
    asks: 'Das Brot ist noch warm. Bringst du es Karl?',
    gift: bread,
    receiver: 'Karl',
    thanks: 'Das duftet ja herrlich! Danke dir.',
  },
  {
    giver: 'Mehmet',
    asks: 'Das Paket für Lena ist bei mir gelandet. Bringst du es ihr?',
    gift: parcel,
    receiver: 'Lena',
    thanks: 'Da ist es ja! Ich habe schon überall gesucht.',
  },
  {
    giver: 'Jonas',
    asks: 'Ich traue mich nicht. Gibst du Marie diesen Brief?',
    gift: letter,
    receiver: 'Marie',
    thanks: 'Von Jonas? Oh! Danke fürs Bringen.',
  },
  {
    giver: 'Greta',
    asks: 'Uwe hat heute Geburtstag. Bringst du ihm die Blumen?',
    gift: flowers,
    receiver: 'Uwe',
    thanks: 'Blumen für mich? Das ist aber lieb!',
  },
  {
    giver: 'Heinz',
    asks: 'Im Paket sind Ersatzteile für den Trecker. Bringst du sie zu Anke?',
    gift: parcel,
    receiver: 'Anke',
    thanks: 'Endlich! Dann läuft er morgen wieder.',
  },
  {
    giver: 'Samira',
    asks: 'Ich habe zu viel gebacken. Magst du Paul ein Brot bringen?',
    gift: bread,
    receiver: 'Paul',
    thanks: 'Genau zur richtigen Zeit, danke!',
  },
  {
    giver: 'Tante Inge',
    asks: 'Die Einladung zum Dorffest muss noch zu Emil. Hilfst du mir?',
    gift: letter,
    receiver: 'Emil',
    thanks: 'Ein Dorffest? Da bin ich dabei!',
  },
  {
    giver: 'Ben',
    asks: 'Ruth hat mir so geholfen. Bringst du ihr die Blumen?',
    gift: flowers,
    receiver: 'Ruth',
    thanks: 'Ach, das war doch selbstverständlich. Wie schön!',
  },
]

const drawn = new Map<Thing, Canvas>()

/** The picture of a thing, with a dark edge. */
export function picture(thing: Thing): Canvas {
  let c = drawn.get(thing)
  if (!c) drawn.set(thing, (c = outline(plain(thing.pixels))))
  return c
}

/** The same without the dark line around it. */
export function plain(pixels: readonly string[]): Canvas {
  const [c, g] = mk(Math.max(...pixels.map((row) => row.length)), pixels.length)
  pixels.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      if (letter !== '.') R(g, x, y, 1, 1, COLOURS[letter])
    }),
  )
  return c
}

/** The sign above a door: a question to the player or a destination. */
export function mark(kind: 'offer' | 'goal'): Canvas {
  return picture(kind === 'offer' ? OFFER : GOAL)
}

const OFFER: Thing = {
  name: 'Auftrag',
  pixels: [
    '.wwwwwwwww.',
    'wwwwrrrwwww',
    'wwwwrrrwwww',
    'wwwwrrrwwww',
    'wwwwrrrwwww',
    'wwwwwrwwwww',
    'wwwwwwwwwww',
    'wwwwrrrwwww',
    'wwwwrrrwwww',
    '.wwwwwwwww.',
    '....www....',
    '.....w.....',
  ],
}
const GOAL: Thing = {
  name: 'Ziel',
  pixels: [
    '...yyyyy...',
    '...yYYYy...',
    '...yYYYy...',
    '...yYYYy...',
    'yyyyYYYyyyy',
    '.yYYYYYYYy.',
    '..yYYYYYy..',
    '...yYYYy...',
    '....yYy....',
    '.....y.....',
  ],
}
