import { free } from '../map/calendar'

/**
 * When the Osterfeldschule has lessons and breaks. The times of the lessons are those
 * that the school gives on its website, the holidays those of North Rhine-Westphalia.
 * Every clock here holds the local time in its UTC fields, see wallClock.
 */

const at = (hour: number, minute: number) => hour * 60 + minute

/** Begin and end of each lesson in minutes since midnight. */
export const LESSONS: readonly [from: number, to: number][] = [
  [at(8, 0), at(8, 45)],
  [at(8, 45), at(9, 30)],
  [at(10, 0), at(10, 45)],
  [at(10, 45), at(11, 30)],
  [at(11, 45), at(12, 30)],
  [at(12, 30), at(13, 15)],
]
/** From here on the doors are open. */
const OPEN = at(7, 45)
/** They eat in the classroom first; then they go out. */
const EATEN = at(9, 40)
/** When those who stay for the afternoon have lunch, do homework, play and go home. */
const LUNCH = at(12, 30)
const HOMEWORK = at(13, 15)
const PLAY = at(14, 0)
const CLOSED = at(16, 0)

/** First and last day of the school holidays, until the year for which they are fixed. */
const HOLIDAYS: readonly [from: string, to: string][] = [
  ['2026-07-20', '2026-09-01'],
  ['2026-10-17', '2026-10-31'],
  ['2026-12-23', '2027-01-06'],
  ['2027-03-22', '2027-04-03'],
  ['2027-05-18', '2027-05-18'],
  ['2027-07-19', '2027-08-31'],
  ['2027-10-23', '2027-11-06'],
  ['2027-12-24', '2028-01-08'],
  ['2028-04-10', '2028-04-22'],
  ['2028-07-10', '2028-08-22'],
  ['2028-10-23', '2028-11-04'],
  ['2028-12-21', '2029-01-05'],
  ['2029-03-26', '2029-04-07'],
  ['2029-05-22', '2029-05-22'],
  ['2029-07-02', '2029-08-14'],
  ['2029-10-15', '2029-10-27'],
  ['2029-12-20', '2030-01-04'],
  ['2030-04-15', '2030-04-27'],
]

/** Are these school holidays? */
export function holidays(clock: Date): boolean {
  const day = clock.toISOString().slice(0, 10)
  return HOLIDAYS.some(([from, to]) => day >= from && day <= to)
}

/** Is there school on this day? */
export const schoolDay = (clock: Date) =>
  clock.getUTCDay() !== 6 && !free(clock) && !holidays(clock)

/** The classes of the school; the number is the year. */
export const CLASSES = ['1a', '2a', '2b', '3a', '3b', '4a', '4b'] as const
export const yearOf = (group: number) => +CLASSES[group][0]

/** How many lessons each year has from Monday to Friday. */
const COUNT = [
  [4, 4, 5, 4, 4],
  [4, 5, 4, 5, 4],
  [5, 5, 5, 6, 5],
  [5, 5, 6, 5, 5],
]

export type Subject =
  | 'Deutsch'
  | 'Mathe'
  | 'Sachunterricht'
  | 'Englisch'
  | 'Kunst'
  | 'Musik'
  | 'Religion'
  | 'Sport'

const MIXED: Subject[] = [
  'Sachunterricht',
  'Kunst',
  'Musik',
  'Deutsch',
  'Religion',
  'Englisch',
]

/** What a class does in a lesson; `day` is 0 on Monday. */
export function subjectOf(group: number, day: number, lesson: number): Subject {
  // There is one gym, so the classes take turns.
  if (lesson < 4 && (day * 4 + lesson) % CLASSES.length === group)
    return 'Sport'
  if (lesson < 2) return (group + day + lesson) % 2 ? 'Mathe' : 'Deutsch'
  const subject = MIXED[(group * 2 + day * 3 + lesson) % MIXED.length]
  // English begins in the third year.
  return subject === 'Englisch' && yearOf(group) < 3 ? 'Mathe' : subject
}

/** What goes on at a time. */
export type Phase =
  /** Nobody is there. */
  | 'closed'
  /** The doors are open, and the first ones come. */
  | 'open'
  | 'lesson'
  /** They eat what they have brought. */
  | 'breakfast'
  | 'break'
  /** Only those are left who stay for the afternoon. */
  | 'homework'
  | 'play'

export interface Now {
  phase: Phase
  /** The number of the lesson, from 0; also of the one that comes after a break. */
  lesson: number
  /** Minutes since midnight. */
  minute: number
  /** 0 is Monday. */
  day: number
}

export function nowAt(clock: Date): Now {
  const minute =
      clock.getUTCHours() * 60 +
      clock.getUTCMinutes() +
      clock.getUTCSeconds() / 60,
    day = (clock.getUTCDay() + 6) % 7,
    lesson = LESSONS.findIndex(([, to]) => minute < to),
    now = (phase: Phase): Now => ({ phase, lesson, minute, day })
  if (!schoolDay(clock) || minute < OPEN || minute >= CLOSED)
    return now('closed')
  if (lesson < 0) return now(minute < PLAY ? 'homework' : 'play')
  if (minute >= LESSONS[lesson][0]) return now('lesson')
  if (lesson === 0) return now('open')
  return now(lesson === 2 && minute < EATEN ? 'breakfast' : 'break')
}

/** Is the school locked and dark, because nobody is there? */
export const shut = (clock: Date) => nowAt(clock).phase === 'closed'

/** Where somebody of the school is. */
export type Whereabouts =
  'home' | 'class' | 'gym' | 'yard' | 'care' | 'library' | 'staff'

/** Is this class still at school in the lesson, or in the break before it? */
export const has = (group: number, { day, lesson }: Now) =>
  lesson >= 0 && lesson < (COUNT[yearOf(group) - 1][day] ?? 0)

/**
 * Where a pupil is. Who `stays` is looked after when the lessons are over. In the rain
 * the breaks are spent inside.
 */
export function pupilAt(
  group: number,
  stays: boolean,
  now: Now,
  rain = false,
): Whereabouts {
  const { phase, lesson, day, minute } = now
  if (phase === 'closed') return 'home'
  if (phase === 'open' || phase === 'breakfast') return 'class'
  if (has(group, now)) {
    if (phase === 'break') return rain ? 'class' : 'yard'
    return subjectOf(group, day, lesson) === 'Sport' ? 'gym' : 'class'
  }
  if (!stays) return 'home'
  // The short care of the morning is in the library.
  if (minute < LUNCH) return phase === 'break' && !rain ? 'yard' : 'library'
  return 'care'
}

/** Where the teacher of a class is. */
export function teacherAt(group: number, now: Now, rain = false): Whereabouts {
  const { phase, lesson, day, minute } = now
  if (phase === 'closed') return 'home'
  if (phase === 'open' || phase === 'breakfast') return 'class'
  if (phase === 'break' && lesson < LESSONS.length) {
    if (rain && has(group, now)) return 'class'
    return group < 2 && !rain ? 'yard' : 'staff'
  }
  if (has(group, now))
    return subjectOf(group, day, lesson) === 'Sport' ? 'gym' : 'class'
  // They prepare the next day for a while.
  return minute < HOMEWORK ? 'staff' : 'home'
}

/** What the player reads about a time, when they come in and when the bell rings. */
export function news(now: Now, clock: Date, rain = false): string {
  const { phase, lesson } = now,
    until = (minute: number) =>
      `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')} Uhr`
  switch (phase) {
    case 'closed':
      return holidays(clock)
        ? 'Es sind Schulferien, alle Kinder haben frei.'
        : schoolDay(clock)
          ? 'Die Schule ist an Schultagen von 7:45 bis 16:00 Uhr offen.'
          : 'Heute ist keine Schule.'
    case 'open':
      return 'Offener Anfang: Um 8:00 Uhr beginnt der Unterricht.'
    case 'lesson':
      return `${lesson + 1}. Stunde bis ${until(LESSONS[lesson][1])}.`
    case 'breakfast':
      return rain
        ? `Frühstückspause in den Klassen. Es regnet, alle bleiben bis ${until(LESSONS[2][0])} drinnen.`
        : `Frühstückspause in den Klassen, danach geht es bis ${until(LESSONS[2][0])} auf den Hof.`
    case 'break':
      return `${rain ? 'Regenpause drinnen' : 'Hofpause'} bis ${until(LESSONS[lesson][0])}.`
    case 'homework':
      return 'Der Unterricht ist aus. In der Betreuung werden Hausaufgaben gemacht.'
    default:
      return 'Nachmittag in der Betreuung: Bis 16:00 Uhr wird gespielt.'
  }
}
