import type { Food } from '../play/pantry'

export type Vegetable =
  Extract<Food, 'tomatoes' | 'carrots' | 'lettuce'> | 'pumpkins'

/** What grows in the rows of the patch, from the back to the front. */
export const ROWS: readonly Vegetable[] = [
  'tomatoes',
  'carrots',
  'lettuce',
  'pumpkins',
]

/** A row of the own patch. */
export interface RowSaved {
  /** When it was sown, in milliseconds since 1970. */
  sown: number
  /** The days on which it was watered, counted from 1970. */
  watered: number[]
  reaped?: true
}

/** On so many days a row must be watered until it is ripe; it grows overnight. */
export const DAYS = 3
/** So many plants stand in a row. */
export const PLANTS = 5
/** The size of the bed and the distance between plants and between rows, in units. */
export const BED = { w: 92, h: 72, plant: 17, row: 17 }
