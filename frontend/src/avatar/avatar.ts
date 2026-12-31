import type { Look } from '../map/art'

/** Colours with the names that screen readers say; hair also has its light. */
type Colour = readonly [name: string, colour: string, light?: string]

const SKIN: Colour[] = [
  ['Hell', '#f2b88c'],
  ['Sehr hell', '#fbdcc0'],
  ['Rosig', '#f0a890'],
  ['Oliv', '#d9a86c'],
  ['Gebräunt', '#c98a5e'],
  ['Braun', '#a56a42'],
  ['Dunkelbraun', '#7a4a2e'],
  ['Sehr dunkel', '#54321f'],
]
const HAIR: Colour[] = [
  ['Kastanie', '#8a4a24', '#b86d35'],
  ['Schwarz', '#2f2320', '#5a4238'],
  ['Dunkelbraun', '#4a2c1c', '#6e4630'],
  ['Hellbraun', '#a8743c', '#cf9c5c'],
  ['Blond', '#d9b25a', '#f2d68a'],
  ['Rot', '#b8481f', '#e07a3c'],
  ['Grau', '#8d8a86', '#b9b6b1'],
  ['Weiß', '#e2ded6', '#ffffff'],
  ['Blau', '#3a62b8', '#6f9be8'],
  ['Grün', '#3a8a52', '#6cc080'],
  ['Rosa', '#d8659a', '#f5a0c4'],
  ['Lila', '#7a4aa8', '#a87ad4'],
]
const CLOTH: Colour[] = [
  ['Rot', '#e0563f'],
  ['Orange', '#e8872e'],
  ['Gelb', '#ffd24a'],
  ['Hellgrün', '#8cc152'],
  ['Grün', '#3f8f6b'],
  ['Türkis', '#3aa6a6'],
  ['Hellblau', '#6fb0e0'],
  ['Blau', '#3f5a94'],
  ['Lila', '#8a5bb0'],
  ['Rosa', '#e888a8'],
  ['Braun', '#6b4a32'],
  ['Beige', '#d8c49a'],
  ['Weiß', '#f0ece0'],
  ['Grau', '#8a8d96'],
  ['Schwarz', '#34323c'],
]
const SHOES: Colour[] = [
  ['Braun', '#5a3420'],
  ['Schwarz', '#2a2420'],
  ['Weiß', '#e8e4da'],
  ['Rot', '#b03a2a'],
  ['Blau', '#3a5a9a'],
  ['Gelb', '#e0b030'],
  ['Grün', '#4a7a4a'],
  ['Rosa', '#d87898'],
]
const NONE = 'Ohne'

type Style = readonly [name: string, look: Partial<Look>]
type Styled =
  'age' | 'cut' | 'beard' | 'glasses' | 'mark' | 'top' | 'bottom' | 'hat'
const STYLES: Record<Styled, Style[]> = {
  age: [
    ['Erwachsen', {}],
    ['Kind', { child: true }],
  ],
  cut: [
    ['Kurz', {}],
    ['Bob', { cut: 'bob' }],
    ['Lang', { long: true }],
    ['Pferdeschwanz', { cut: 'tail' }],
    ['Zöpfe', { cut: 'plaits' }],
    ['Dutt', { cut: 'bun' }],
    ['Locken', { cut: 'curls' }],
    ['Irokese', { cut: 'mohawk' }],
    ['Glatze', { cut: 'bald' }],
    ['Stacheln', { cut: 'spikes' }],
    ['Vokuhila', { cut: 'mullet' }],
    ['Dreadlocks', { cut: 'dreads' }],
    ['Halbglatze', { cut: 'ring' }],
    ['Zwei Dutts', { cut: 'buns' }],
    ['Langer Pony', { cut: 'fringe' }],
  ],
  beard: [
    [NONE, {}],
    ['Schnurrbart', { moustache: true }],
    ['Vollbart', { beard: true }],
    ['Drei-Tage-Bart', { whiskers: 'stubble' }],
    ['Ziegenbart', { whiskers: 'goatee' }],
    ['Backenbart', { whiskers: 'chops' }],
    ['Zwirbelbart', { whiskers: 'curled' }],
    ['Henriquatre', { whiskers: 'circle' }],
    ['Rauschebart', { whiskers: 'long' }],
    ['Wikingerbart', { whiskers: 'braided' }],
  ],
  glasses: [
    [NONE, {}],
    ['Brille', { glasses: 'clear' }],
    ['Sonnenbrille', { glasses: 'dark' }],
    ['Runde Brille', { glasses: 'round' }],
    ['Dicke Brille', { glasses: 'thick' }],
    ['Herzbrille', { glasses: 'hearts' }],
    ['Augenklappe', { glasses: 'patch' }],
  ],
  mark: [
    [NONE, {}],
    ['Sommersprossen', { mark: 'freckles' }],
    ['Leberfleck', { mark: 'mole' }],
    ['Narbe', { mark: 'scar' }],
    ['Pflaster', { mark: 'plaster' }],
    ['Schminke', { mark: 'paint' }],
  ],
  top: [
    ['Pullover', {}],
    ['T-Shirt', { top: 'tshirt' }],
    ['Streifen', { top: 'stripes' }],
    ['Kariert', { top: 'check' }],
    ['Jacke', { top: 'jacket' }],
    ['Latzhose', { top: 'overall' }],
  ],
  bottom: [
    ['Lange Hose', {}],
    ['Kurze Hose', { bottom: 'shorts' }],
    ['Rock', { bottom: 'skirt' }],
  ],
  hat: [
    [NONE, {}],
    ['Kappe', { headgear: 'cap' }],
    ['Mütze', { headgear: 'beanie' }],
    ['Hut', {}],
    ['Strohhut', { headgear: 'straw' }],
    ['Stirnband', { headgear: 'band' }],
    ['Baskenmütze', { headgear: 'beret' }],
    ['Cowboyhut', { headgear: 'cowboy' }],
    ['Zylinder', { headgear: 'topper' }],
    ['Kopfhörer', { headgear: 'phones' }],
    ['Blumenkranz', { headgear: 'wreath' }],
  ],
}
const SCARF = [[NONE, ''] as Colour, ...CLOTH]
/** The first has no colour of its own: it is that of the hair. */
const BEARD = [['Wie das Haar', ''] as Colour, ...HAIR]
const EYES: Colour[] = [
  ['Dunkel', '#2b1a24'],
  ['Braun', '#8a4a24'],
  ['Blau', '#3a7ad8'],
  ['Grün', '#3a9a4a'],
  ['Grau', '#8a93a0'],
  ['Bernstein', '#d08a20'],
  ['Lila', '#8a5bb0'],
]
const EARS: Colour[] = [
  [NONE, ''],
  ['Gold', '#ffd24a'],
  ['Silber', '#c4c8d0'],
  ['Rot', '#d2342c'],
  ['Grün', '#3f8f6b'],
  ['Blau', '#3a7ad8'],
]

const colours = (list: Colour[]) => ({ kind: 'colour', list }) as const,
  styles = (list: Style[], show: 'all' | 'head' | 'beard' | 'body') =>
    ({ kind: 'style', list, show }) as const

/**
 * What can be chosen, and from which lists. The server and other games know only the
 * numbers: new entries go to the end of a list, and none may be taken away.
 */
export const PARTS = {
  age: { title: 'Alter', ...styles(STYLES.age, 'all') },
  skin: { title: 'Haut', ...colours(SKIN) },
  beard: { title: 'Bart', ...styles(STYLES.beard, 'beard') },
  beardColour: { title: 'Bartfarbe', ...colours(BEARD) },
  glasses: { title: 'Brille', ...styles(STYLES.glasses, 'head') },
  eyes: { title: 'Augenfarbe', ...colours(EYES) },
  mark: { title: 'Im Gesicht', ...styles(STYLES.mark, 'head') },
  cut: { title: 'Frisur', ...styles(STYLES.cut, 'head') },
  hair: { title: 'Haarfarbe', ...colours(HAIR) },
  top: { title: 'Oberteil', ...styles(STYLES.top, 'body') },
  shirt: { title: 'Farbe oben', ...colours(CLOTH) },
  bottom: { title: 'Hose oder Rock', ...styles(STYLES.bottom, 'body') },
  pants: { title: 'Farbe unten', ...colours(CLOTH) },
  shoes: { title: 'Schuhe', ...colours(SHOES) },
  hat: { title: 'Kopfbedeckung', ...styles(STYLES.hat, 'head') },
  hatColour: { title: 'Farbe der Kopfbedeckung', ...colours(CLOTH) },
  ears: { title: 'Ohrringe', ...colours(EARS) },
  scarf: { title: 'Schal', ...colours(SCARF) },
}
export type Part = keyof typeof PARTS
export const ALL = Object.keys(PARTS) as Part[]

/** A figure that a player has built: for each part the number of what was chosen. */
export type Avatar = Record<Part, number>

/** The figure of whoever has not built one. */
export const USUAL: Avatar = {
  age: 0,
  skin: 0,
  beard: 0,
  beardColour: 0,
  glasses: 0,
  eyes: 0,
  mark: 0,
  cut: 0,
  hair: 0,
  top: 0,
  shirt: 0,
  bottom: 0,
  pants: 7,
  shoes: 0,
  hat: 0,
  hatColour: 7,
  ears: 0,
  scarf: 3,
}

/** Reads an avatar; what this version of the game does not know becomes the usual. */
export function readAvatar(value: unknown): Avatar | null {
  if (typeof value !== 'object' || !value || Array.isArray(value)) return null
  const given = value as Partial<Avatar>,
    avatar = { ...USUAL }
  for (const part of ALL) {
    const n = given[part]
    if (Number.isInteger(n) && n! >= 0 && n! < PARTS[part].list.length)
      avatar[part] = n!
  }
  return avatar
}

export function lookFrom(avatar: Avatar): Look {
  const [, hair, hl] = HAIR[avatar.hair],
    scarf = SCARF[avatar.scarf][1],
    child = avatar.age === 1
  return {
    ...STYLES.age[avatar.age][1],
    skin: SKIN[avatar.skin][1],
    hair,
    hl: hl!,
    shirt: CLOTH[avatar.shirt][1],
    pants: CLOTH[avatar.pants][1],
    shoe: SHOES[avatar.shoes][1],
    ...(scarf && { scarf }),
    ...(avatar.hat && { hat: CLOTH[avatar.hatColour][1] }),
    ...STYLES.cut[avatar.cut][1],
    // A child keeps the choice for when it is a grown-up again.
    ...(!child && STYLES.beard[avatar.beard][1]),
    ...(!child &&
      avatar.beardColour && { beardHair: BEARD[avatar.beardColour][1] }),
    ...STYLES.glasses[avatar.glasses][1],
    ...(avatar.eyes && { eyes: EYES[avatar.eyes][1] }),
    ...STYLES.mark[avatar.mark][1],
    ...(avatar.ears && { ears: EARS[avatar.ears][1] }),
    ...STYLES.top[avatar.top][1],
    ...STYLES.bottom[avatar.bottom][1],
    ...STYLES.hat[avatar.hat][1],
  }
}

/** What not everybody has is left out more often than the rest. */
const RARE: Partial<Record<Part, number>> = {
  beard: 0.3,
  beardColour: 0.15,
  glasses: 0.3,
  eyes: 0.6,
  mark: 0.25,
  ears: 0.25,
  hat: 0.35,
  scarf: 0.35,
}

/** A figure by chance, but as old as wanted. */
export function randomAvatar(age = 0, random = Math.random): Avatar {
  const avatar = { ...USUAL, age }
  for (const part of ALL)
    if (part !== 'age')
      avatar[part] =
        random() < (RARE[part] ?? 1)
          ? Math.floor(random() * PARTS[part].list.length)
          : 0
  return avatar
}
