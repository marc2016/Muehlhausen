import { easter } from '../map/calendar'

// The feasts of the village through the year: when and where they are.

export type FeastName =
  'knut' | 'easterFire' | 'may' | 'barbecue' | 'summer' | 'christmas'
/** Where feasts take place, see `sites.ts`. */
export type SiteName = 'fireStation' | 'fairground' | 'stream'

export interface Feast {
  name: FeastName
  title: string
  /** Where it is, as it stands on the poster. */
  place: string
  site: SiteName
  /** The word on the small poster, at most 13 units wide, see `posters.ts`. */
  word: string
  /** What there is, for the poster on the phone. */
  invites: string
  /** Its first day in a year. */
  day: (year: number) => number
  /** It lasts so many days, and is open between these hours on each of them. */
  days: number
  open: number
  close: number
}

const HOUR = 3.6e6
const DAY = 24 * HOUR
/** Posters hang so many days before. */
export const AHEAD = 14
/** In the morning everything is put up, and taken down so many hours after the end. */
const SET_UP = 8
const TAKEN_DOWN = 2

const date = (year: number, month: number, day: number) =>
  Date.UTC(year, month - 1, day)
/** The `n`th Saturday of a month. */
const saturday = (year: number, month: number, n: number) => {
  const first = date(year, month, 1),
    until = (6 - new Date(first).getUTCDay() + 7) % 7
  return first + (until + 7 * (n - 1)) * DAY
}
/** The last Sunday before Christmas Day. */
const fourthAdvent = (year: number) => {
  const christmas = date(year, 12, 25)
  return christmas - (new Date(christmas).getUTCDay() || 7) * DAY
}

/** In the order of the year. */
export const FEASTS: readonly Feast[] = [
  {
    name: 'knut',
    title: 'Knutfest',
    place: 'an der Feuerwehr',
    site: 'fireStation',
    word: 'KNUT',
    invites:
      'Die Feuerwehr verbrennt die alten Weihnachtsbäume. Dazu gibt es Bratwurst und Kinderpunsch.',
    day: (year) => saturday(year, 1, 2),
    days: 1,
    open: 16,
    close: 21,
  },
  {
    name: 'easterFire',
    title: 'Osterfeuer',
    place: 'an der Feuerwehr',
    site: 'fireStation',
    word: 'OSTERN',
    invites: 'Ein großes Feuer, Bratwurst und kalte Getränke.',
    day: (year) => +easter(year) - DAY,
    days: 1,
    open: 17,
    close: 23,
  },
  {
    name: 'may',
    title: 'Tanz in den Mai',
    place: 'auf dem Platz Zum Osterfeld',
    site: 'fairground',
    word: 'MAI',
    invites: 'Maibaum, Musik und Tanz bis Mitternacht.',
    day: (year) => date(year, 4, 30),
    days: 1,
    open: 17,
    close: 24,
  },
  {
    name: 'barbecue',
    title: 'Grillfest der Feuerwehr',
    place: 'an der Feuerwehr',
    site: 'fireStation',
    word: 'GRILLEN',
    invites: 'Bratwurst, Pommes, kühle Getränke und eine Hüpfburg.',
    day: (year) => saturday(year, 6, 3),
    days: 1,
    open: 14,
    close: 22,
  },
  {
    name: 'summer',
    title: 'Sommerfest',
    place: 'auf dem Platz Zum Osterfeld',
    site: 'fairground',
    word: 'SOMMER',
    invites: 'Zwei Tage Musik, Hüpfburg, Gegrilltes und Süßes.',
    day: (year) => saturday(year, 8, 2),
    days: 2,
    open: 14,
    close: 22,
  },
  {
    name: 'christmas',
    title: 'Weihnachtsfeier',
    place: 'am Mühlbach, beim Weihnachtsbaum',
    site: 'stream',
    word: 'ADVENT',
    invites:
      'Buden mit Lichtern, Lebkuchen, Kinderpunsch und Weihnachtslieder.',
    // On the third weekend of Advent.
    day: (year) => fourthAdvent(year) - 8 * DAY,
    days: 2,
    open: 15,
    close: 21,
  },
]

/** A feast of a certain year. */
export interface Occasion {
  feast: Feast
  /** The beginning of its first day, and when it closes on the last, as the clocks show it. */
  from: number
  to: number
  /** The stalls stand there. */
  built: boolean
  /** The guests are there, and the stalls sell. */
  open: boolean
  /** It is today, and not over yet. */
  today: boolean
}

const WEEKDAYS = [
  'Sonntag',
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
  'Samstag',
]

/** The feast that the village talks about now: the next one of which posters hang, or null. */
export function feastAt(clock: Date): Occasion | null {
  const now = +clock,
    year = clock.getUTCFullYear()
  for (const feast of FEASTS) {
    const from = feast.day(year),
      { days, open, close } = feast,
      to = from + (days - 1) * DAY + close * HOUR
    if (now < from - AHEAD * DAY || now >= to + TAKEN_DOWN * HOUR) continue
    const day = Math.floor((now - from) / DAY),
      hour = (now - from - day * DAY) / HOUR,
      on = day >= 0 && day < days
    return {
      feast,
      from,
      to,
      built: now >= from + SET_UP * HOUR,
      open: on && hour >= open && hour < close,
      today: on && hour < close,
    }
  }
  return null
}

/** The date as it stands on the small posters, such as `9.1`. */
export function shortDate(from: number): string {
  const day = new Date(from)
  return `${day.getUTCDate()}.${day.getUTCMonth() + 1}`
}

/** The days and hours in words, such as `Samstag, 9. Januar, 16 bis 21 Uhr`. */
export function dateOf({
  feast,
  from,
}: Pick<Occasion, 'feast' | 'from'>): string {
  const on = (at: number) =>
      new Date(at).toLocaleDateString('de-DE', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'long',
      }),
    named = (at: number) => WEEKDAYS[new Date(at).getUTCDay()],
    last = from + (feast.days - 1) * DAY,
    days =
      feast.days > 1
        ? `${named(from)} und ${named(last)}, ${on(from)} und ${on(last)}`
        : `${named(from)}, ${on(from)}`
  return `${days}, ${feast.open} bis ${feast.close} Uhr`
}
