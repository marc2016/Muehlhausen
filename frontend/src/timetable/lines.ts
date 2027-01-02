/** What the timetable on the phone knows about the trains and buses. */

/** A place, in units. */
export interface Spot {
  x: number
  y: number
}

export interface Stop extends Spot {
  name: string
}

/** What happens on a line in this moment. */
export interface Moment {
  /** In so many seconds the next one is at each stop, or null if none is on its way. */
  seconds: (number | null)[]
  /** Does one stand there right now? */
  here: boolean[]
  /** Those on their way: the last stop behind them, and which part of the way to the next. */
  on: { leg: number; part: number }[]
}

/** A closed line on which players can ride along. */
export interface Line {
  /** What it is called; both directions of a line have the same name. */
  name: string
  /** Where it goes, if that is known; otherwise its stops tell. */
  towards?: string
  stops: Stop[]
  /** Does it come back on the way that it went? */
  returns?: boolean
  /** The way from each stop to the next one, and from the last to the first. */
  legs: Spot[][]
  now(): Moment
}

/** What the plan at a bus stop tells about one direction of a line. */
export interface Service {
  /** What the line is called, and the how manieth of all lines it is. */
  name: string
  number: number
  /** Where it goes from here, such as "zum See". */
  goal: string | null
  /** In so many seconds its next buses are here, the soonest first. */
  seconds: number[]
  /** Does one of them stand here now? */
  here: boolean
  /** The stops that follow, until it is back here, and how many seconds it takes to get there. */
  after: { name: string; seconds: number }[]
  /** Its whole way. */
  line: Line
}
