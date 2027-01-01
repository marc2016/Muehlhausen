import { temperatureOf } from '../forecast/temperature'
import { ofYear, type SeasonName, type YearSeason } from './art'
import { sinceEaster } from './calendar'
import { free } from './routine'
import { lightOf, sunHeight } from './sun'
import type { Weather } from './weather'

// What the villagers say when the player comes close. It suits the time of day, the
// season, the weather and the special days of the year.

/** What people notice of the time and the weather. */
export type Air = Omit<Weather, 'wet'> & {
  /** What the village looks like; an admin can choose another season than the date's. */
  season: SeasonName
  /** The local time in its UTC fields. */
  clock: Date
}
export const FAIR: Air = {
  season: 'sommer',
  clock: new Date(Date.UTC(2026, 6, 10, 12)),
  rain: 0,
  snow: 0,
  storm: 0,
  grey: 0,
}

/** The time on the clocks, in hours. */
export const hourOf = ({ clock }: Air) =>
  clock.getUTCHours() + clock.getUTCMinutes() / 60

/** What is known when somebody looks for words. */
interface Facts {
  hour: number
  /** Month and day, such as 1224. */
  date: number
  /** Days since Easter Sunday. */
  easter: number
  dark: boolean
  /** Neither rain nor snow falls, and the sky is not grey. */
  fine: boolean
  snows: boolean
  /** Degrees Celsius. */
  warm: number
}
/** Words, and when they fit; without a condition always. */
type Line = string | [words: string, fits: (f: Facts) => boolean]

const fitting = (lines: Line[], facts: Facts): string[] =>
  lines.flatMap((line) =>
    typeof line === 'string' ? line : line[1](facts) ? line[0] : [],
  )

type Part = 'morning' | 'noon' | 'day' | 'evening' | 'night'
export function partOf(hour: number): Part {
  if (hour < 4 || hour >= 22) return 'night'
  if (hour < 11) return 'morning'
  if (hour >= 11.5 && hour < 13.5) return 'noon'
  return hour < 18 ? 'day' : 'evening'
}

const DAYTIME: Record<Part, string[]> = {
  morning: ['Guten Morgen!', 'Morgen!', 'Moin!'],
  noon: ['Mahlzeit!', 'Tach!', 'Hallo!'],
  day: [
    'Moin!',
    'Tach!',
    'Hallo!',
    'Guten Tag!',
    'Glück auf!',
    'Na, wie isset?',
    'Schön hier, ne?',
  ],
  evening: ['Guten Abend!', "'n Abend!", 'Schönen Abend noch!'],
  night: ["'n Abend!", 'So spät noch unterwegs?', 'Gute Nacht!'],
}
const CHILD_DAYTIME: Record<Part, string[]> = {
  morning: ['Guten Morgen!', 'Hallo!', 'Bin noch müde!'],
  noon: ['Hallo!', 'Ich hab Hunger!', 'Spielst du mit?'],
  day: [
    'Hallo!',
    'Hallihallo!',
    'Spielst du mit?',
    'Fang mich doch!',
    'Guck mal, was ich kann!',
  ],
  evening: ['Guten Abend!', 'Hallo!', 'Ich muss bald ins Bett!'],
  night: ['Ich bin noch wach!', 'Hallo!'],
}
const INSIDE: Record<Part, string[]> = {
  morning: ['Morgen! Auch ’n Kaffee?', 'Guten Morgen!', 'So früh schon auf?'],
  noon: ['Mahlzeit! Komm rein!', 'Mahlzeit! Hasse Hunger?', 'Oh, Besuch!'],
  day: [
    'Moin! Komm rein!',
    'Tach! Schön, dat du da bist.',
    'Na, magste ’n Kaffee?',
    'Fühl dich wie zu Hause!',
    'Oh, Besuch!',
  ],
  evening: [
    'Guten Abend! Komm rein!',
    "'n Abend! Setz dich doch dazu!",
    'Oh, Besuch am Abend!',
  ],
  night: ['So spät noch Besuch?', "'n Abend! Kannse nich schlafen?"],
}
const CHILD_INSIDE: Record<Part, string[]> = {
  morning: ['Guten Morgen!', 'Ich hab gut geschlafen!', 'Ich wohn hier!'],
  noon: ['Hallo!', 'Wat gibbet zu essen?', 'Ich wohn hier!'],
  day: [
    'Hallo!',
    'Spielst du mit mir?',
    'Ich wohn hier!',
    'Kuck ma, mein Bett!',
  ],
  evening: ['Guten Abend!', 'Ich will noch nich ins Bett!', 'Ich wohn hier!'],
  night: ['Ich bin noch wach!', 'Hallo!'],
}

const inDay = ({ hour }: Facts) => hour >= 9 && hour < 18
const inEvening = ({ hour }: Facts) => hour >= 18 && hour < 22
const inMorning = ({ hour }: Facts) => partOf(hour) === 'morning'
/** Dark already, although it is not late. */
const early = ({ hour, dark }: Facts) => dark && hour >= 15 && hour < 20
const light = (f: Facts) => inEvening(f) && f.hour >= 19 && !f.dark

const SEASONAL: Record<YearSeason, Line[]> = {
  fruehling: [
    ['Endlich Frühling!', (f) => inDay(f) && f.warm >= 8],
    ['Allet blüht schon!', (f) => inDay(f) && !f.snows],
    ['Hörse die Vögel?', (f) => inMorning(f) && !f.dark && !f.snows],
    ['Wird schon länger hell, ne?', light],
  ],
  sommer: [
    ['Schöner Sommertag, ne?', (f) => inDay(f) && f.fine && f.warm >= 18],
    ['Boah, wat ne Hitze!', (f) => inDay(f) && f.warm >= 25],
    ['Dat wird ’n schöner Tag!', (f) => inMorning(f) && f.fine && !f.dark],
    ['Noch so schön hell!', light],
    ['Lauer Abend, ne?', (f) => inEvening(f) && f.fine && f.warm >= 17],
  ],
  herbst: [
    ['Überall dat Laub!', (f) => inDay(f) && !f.snows],
    ['Schön bunt, die Bäume!', (f) => inDay(f) && !f.snows],
    ['Wird langsam frisch, ne?', (f) => f.warm < 12],
    ['Wird schon früh dunkel!', early],
  ],
  winter: [
    ['Kalt heute, ne?', (f) => f.warm < 5],
    ['Zieh dich bloß warm an!', (f) => f.warm < 3],
    ['Schon wieder dunkel!', early],
    ['Noch ganz dunkel draußen!', (f) => f.dark && inMorning(f)],
  ],
}
const CHILD_SEASONAL: Record<YearSeason, Line[]> = {
  fruehling: [
    ['Ich hab ’n Marienkäfer!', (f) => inDay(f) && f.warm >= 10],
    ['Draußen blüht allet!', (f) => inDay(f) && !f.snows],
  ],
  sommer: [
    ['Ich will ’n Eis!', (f) => inDay(f) && f.warm >= 18],
    ['Kommst du mit zum See?', (f) => inDay(f) && f.warm >= 22],
    ['Is ja noch hell!', light],
  ],
  herbst: [
    ['Ich sammel Kastanien!', (f) => inDay(f) && !f.snows],
    ['Blätter sind toll!', (f) => inDay(f) && !f.snows],
  ],
  winter: [
    ['Mir is kalt!', (f) => f.warm < 3],
    ['Schon dunkel? Menno!', early],
  ],
}
/** Snow may fall whatever the season. */
const SNOWING: Line[] = [
  ['Kuck ma, et schneit!', (f) => f.snows],
  ['Wat’n Schneetreiben!', (f) => f.snows],
]
const CHILD_SNOWING: Line[] = [
  ['Juhu, Schnee!', (f) => f.snows],
  ['Baust du mit mir ’n Schneemann?', (f) => f.snows && !f.dark],
]
const COMING_IN: Line[] = [
  ['Komm rein, is kalt draußen!', (f) => f.warm < 5],
  ['Hier drin isset schön kühl!', (f) => inDay(f) && f.warm >= 25],
]

const on =
  (...dates: number[]) =>
  ({ date }: Facts) =>
    dates.includes(date)
const easter =
  (from: number, to = from) =>
  (f: Facts) =>
    f.easter >= from && f.easter <= to
const christmas = on(1224, 1225, 1226)
const newYear = ({ date }: Facts) => date >= 101 && date <= 106
const advent = ({ date }: Facts) => date >= 1201 && date <= 1223
const halloween = (f: Facts) => f.date === 1031 && f.hour >= 15

const FEASTS: Line[] = [
  ['Frohes Neues!', newYear],
  ['Alles Gute fürs neue Jahr!', newYear],
  ['Gut reingerutscht?', on(101, 102)],
  ['Helau!', easter(-52, -47)],
  ['Schöne Ostertage!', easter(-2, 1)],
  ['Frohe Ostern!', easter(0, 1)],
  ['Schönen ersten Mai!', on(501)],
  ['Schöne Pfingsten!', easter(49, 50)],
  ['Hasse wat Süßes im Haus?', halloween],
  ['Heute gibbet Stutenkerle!', on(1111)],
  ['Schöne Adventszeit!', advent],
  ['Schon alle Geschenke?', advent],
  ['Wat war im Stiefel?', on(1206)],
  ['Frohe Weihnachten!', christmas],
  ['Schöne Feiertage!', christmas],
  ['Guten Rutsch!', ({ date }) => date >= 1227],
  ['Komm gut rüber!', on(1230, 1231)],
]
const CHILD_FEASTS: Line[] = [
  ['Frohes Neues!', newYear],
  ['Ich war bis zwölf wach!', on(101, 102)],
  ['Helau! Kamelle!', easter(-52, -47)],
  ['Frohe Ostern!', easter(0, 1)],
  ['Ich such noch Ostereier!', easter(0, 1)],
  ['Süßes oder Saures!', halloween],
  ['Buh!', halloween],
  ['Ich hab ne Laterne!', on(1111)],
  ['Is bald Weihnachten?', advent],
  ['Der Nikolaus war da!', on(1206)],
  ['Frohe Weihnachten!', christmas],
  ['Heute kommt der Weihnachtsmann!', on(1224)],
  ['Ich hab Geschenke gekriegt!', on(1225, 1226)],
  ['Guten Rutsch!', ({ date }) => date >= 1227],
]

const WET: Line[] = [
  'So ein Sauwetter!',
  'Regnet wie aus Eimern!',
  'Schirm vergessen?',
  ['Gut für den Garten!', (f) => f.date >= 301 && f.date <= 1031],
]
const CHILD_WET = ['Juhu, Pfützen!', 'Platsch!', 'Ich werd gar nicht nass!']
const STORMY = ['Schnell nach Hause!', 'Hömma, dat donnert!']
const INSIDE_WET = ['Komm rein, bisse nass?', 'Bleib ma, bis et aufhört!']

function factsOf(air: Air): Facts {
  const { clock, season, rain, snow, grey } = air
  return {
    hour: hourOf(air),
    date: (clock.getUTCMonth() + 1) * 100 + clock.getUTCDate(),
    easter: sinceEaster(clock),
    dark: lightOf(sunHeight(clock)).night > 0.5,
    fine: rain < 0.05 && snow < 0.05 && grey < 0.4,
    snows: snow > 0.2,
    warm: temperatureOf(clock, season, air),
  }
}

/** What fits the time of day; at the weekend people wish each other a good one. */
function daytime(
  { clock }: Air,
  hour: number,
  child: boolean,
  inside: boolean,
) {
  const part = partOf(hour)
  if (child) return (inside ? CHILD_INSIDE : CHILD_DAYTIME)[part]
  const list = [...(inside ? INSIDE : DAYTIME)[part]],
    day = clock.getUTCDay()
  if (inside) return list
  if (hour >= 8 && hour < 18) {
    if (day === 0) list.push('Schönen Sonntag!')
    if (day === 6 || (day === 5 && hour >= 13)) list.push('Schönes Wochenende!')
  }
  if (!free(clock) && day !== 6 && hour >= 16 && hour < 20)
    list.push('Schönen Feierabend!')
  return list
}

export interface Speaker {
  child?: boolean
  /** Is this one at home? */
  inside?: boolean
  /** What else this one has to say. */
  own?: string[] | null
}

/** All that somebody may say now, each list with how likely something of it is said. */
export function choices(
  air: Air,
  { child = false, inside = false, own = null }: Speaker = {},
): [chance: number, words: string[]][] {
  const facts = factsOf(air),
    { storm, rain } = air,
    season = (child ? CHILD_SEASONAL : SEASONAL)[ofYear(air.season)],
    snowing = child ? CHILD_SNOWING : SNOWING,
    wet = inside ? INSIDE_WET : child ? CHILD_WET : fitting(WET, facts),
    lists: [number, string[]][] = [
      [storm > 0.5 && !inside ? 1 : 0, STORMY],
      [rain > 0.4 && !(child && inside) ? 0.6 : 0, wet],
      [0.5, fitting(child ? CHILD_FEASTS : FEASTS, facts)],
      [0.5, own ?? []],
      [
        0.4,
        fitting(
          [...season, ...snowing, ...(inside && !child ? COMING_IN : [])],
          facts,
        ),
      ],
      [1, daytime(air, facts.hour, child, inside)],
    ]
  return lists.filter(([chance, words]) => chance && words.length)
}

/** What somebody says to the player who comes close. */
export function greeting(
  air: Air,
  random: () => number,
  speaker?: Speaker,
): string {
  const lists = choices(air, speaker),
    [, words] = lists.find(([chance]) => random() < chance) ?? lists.at(-1)!
  return words[Math.floor(random() * words.length)]
}
