/**
 * The pictures of the whole map that are made beforehand, because painting all houses
 * takes minutes. One shows everything, and squares show twice as much as it can.
 */
export const FAR = {
  /** Metres along the side of a square. */
  span: 512,
  /** Pixels for a metre in the squares, and in the picture of everything. */
  fine: 2,
  plain: 0.5,
}

export const farName = (u: number, v: number) => `far/${u}-${v}.webp`
