import { hash } from '../map/art'
import { type Subject, yearOf } from './times'

/** What is asked, answered and written on the board in a lesson. */
export interface Task {
  /** The lines on the board; the answer is added when somebody has given it. */
  board: string[]
  solved: string
  ask: string
  answer: string
}

const pick = <T>(list: readonly T[], n: number, salt: number) =>
  list[Math.floor(hash(n, salt, 947) * list.length)]
const between = (least: number, most: number, n: number, salt: number) =>
  least + Math.floor(hash(n, salt, 947) * (most - least + 1))

/** A sum that suits the year, with its result. */
export function sum(year: number, n: number): [task: string, result: number] {
  const plus = (most: number): [string, number] => {
    const a = between(2, most - 2, n, 1),
      b = between(1, most - a, n, 2)
    return hash(n, 3, 947) < 0.5
      ? [`${a} + ${b}`, a + b]
      : [`${a + b} - ${b}`, a]
  }
  if (year === 1) return plus(20)
  if (year === 2) return plus(100)
  const a = between(3, 10, n, 4),
    b = between(year === 3 ? 2 : 11, year === 3 ? 10 : 25, n, 5)
  return hash(n, 6, 947) < 0.5 ? [`${a} · ${b}`, a * b] : [`${a * b} : ${a}`, b]
}

type Known = [ask: string, answer: string, board: string]

const KNOWN: Record<Exclude<Subject, 'Mathe' | 'Sport'>, Known[]> = {
  Deutsch: [
    ['Womit fängt Mühle an?', 'Mit M!', 'M wie Mühle'],
    ['Was reimt sich auf Haus?', 'Maus!', 'Haus - Maus'],
    ['Wie viele Silben hat Schu-le?', 'Zwei!', 'Schu-le'],
    ['Wer liest den Satz vor?', 'Der Hund bellt laut.', 'Der Hund'],
    ['Ist laufen ein Tuwort?', 'Ja, ein Verb!', 'laufen: Verb'],
    ['Schreibt man Baum groß?', 'Ja, ein Nomen!', 'der Baum'],
  ],
  Sachunterricht: [
    ['Wie heißt der Bach im Dorf?', 'Mühlbach!', 'Unser Dorf'],
    ['Woran wachsen Eicheln?', 'An der Eiche!', 'Der Wald'],
    ['Was heißt Rot an der Ampel?', 'Stehen bleiben!', 'Im Verkehr'],
    ['Was macht die Mühle?', 'Mehl!', 'Vom Korn zum Mehl'],
    ['Was frisst ein Igel?', 'Käfer und Würmer!', 'Der Igel'],
    ['Wie heißt unsere Stadt?', 'Unna!', 'Unser Kreis'],
  ],
  Englisch: [
    ['What is a dog?', 'Ein Hund!', 'dog'],
    ['How are you?', "I'm fine!", 'How are you?'],
    ['What colour is grass?', 'Green!', 'green'],
    ['Can you count?', 'One, two, three!', '1 2 3'],
  ],
  Kunst: [
    ['Was malt ihr heute?', 'Die Mühle am Bach!', 'Unser Bild'],
    ['Blau und Gelb ergibt?', 'Grün!', 'Farben mischen'],
    ['Wer braucht noch Papier?', 'Ich, bitte!', 'Basteln'],
  ],
  Musik: [
    ['Welches Lied singen wir?', 'Das vom Kuckuck!', 'Wir singen'],
    ['Wer spielt die Triangel?', 'Ich! Ich!', 'Instrumente'],
    ['Klatscht ihr mit?', 'Ta, ta, titi, ta!', 'Rhythmus'],
  ],
  Religion: [
    ['Was ist euch wichtig?', 'Meine Freunde!', 'Freundschaft'],
    ['Wem habt ihr geholfen?', 'Meiner Oma!', 'Teilen'],
    ['Was feiern wir im Dezember?', 'Weihnachten!', 'Feste im Jahr'],
  ],
}

/** The task with number `n` in a lesson of a class. */
export function taskOf(
  subject: Exclude<Subject, 'Sport'>,
  group: number,
  n: number,
): Task {
  const salt = n * 8 + group
  if (subject === 'Mathe') {
    const [task, result] = sum(yearOf(group), salt)
    return {
      board: [`${task} =`],
      solved: `${task} = ${result}`,
      ask: `Was ist ${task}?`,
      answer: `${result}!`,
    }
  }
  const [ask, answer, board] = pick(KNOWN[subject], salt, 8)
  return { board: [board], solved: board, ask, answer }
}

/** How long a task takes, in seconds, and when what happens in it. */
export const TASK = 18
export type Moment = 'asks' | 'hands' | 'answers' | 'praise' | 'quiet'
export function momentOf(time: number): Moment {
  const t = ((time % TASK) + TASK) % TASK
  return t < 3
    ? 'asks'
    : t < 6
      ? 'hands'
      : t < 8.5
        ? 'answers'
        : t < 10.5
          ? 'praise'
          : 'quiet'
}

export const PRAISE = ['Richtig!', 'Super!', 'Genau!', 'Klasse gemacht!']
export const QUIET = ['Jetzt arbeitet jeder für sich.', 'Schön leise, bitte.']
export const EATING = [
  'Apfel gegen Brezel?',
  'Hasse auch Käsebrot?',
  'Gleich geht et raus!',
]
export const BEFORE = ['Guten Morgen!', 'Hasse die Hausaufgaben?', 'Morgen!']
export const CARE = {
  lunch: ['Heute gibt et Nudeln!', 'Kann ich noch wat haben?', 'Lecker!'],
  homework: ['Nur noch eine Aufgabe!', 'Wie schreibt man dat?', 'Fertig!'],
  play: ['Spielse mit?', 'Ich bau ne Mühle!', 'Du bis dran!'],
}
export const READING = ['Dat Buch is spannend!', 'Psst, ich lese.']
export const GYM = ['Schneller!', 'Fang mich doch!', 'Puh!', 'Noch ne Runde!']
export const COACH = ['Und los!', 'Noch zwei Runden!', 'Prima!']
