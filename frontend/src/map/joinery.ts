import { type Ctx, hash, mix, R } from './art'

/** Colours and parts that many pieces of furniture share. */

export const WOOD = [
  ['#8a5a34', '#a87442', '#c08a52'],
  ['#5f3c28', '#7a4e33', '#936243'],
  ['#b08a5c', '#caa574', '#dcbb8c'],
]
export const FABRIC = [
  ['#8c3a3a', '#b04a46', '#c9655c'],
  ['#35557f', '#466c9c', '#5f87b8'],
  ['#3f6b4b', '#54875f', '#6fa37a'],
  ['#8a6a2c', '#b18a3c', '#cda652'],
  ['#5d4a78', '#776096', '#927bb0'],
]
export const PAPER = [
  '#e9dcc0',
  '#cfdcd2',
  '#d9cfe0',
  '#e6cdb8',
  '#c9d6e2',
  '#e8e2d4',
]
export const pick = <T>(list: T[], seed: number, n: number) =>
  list[Math.floor(hash(seed, n, 141) * list.length)]

/** A cupboard with a top `d` deep and a front below it. */
export function box(g: Ctx, w: number, h: number, d: number, c: string[]) {
  R(g, 0, 0, w, h, c[1])
  R(g, 0, 0, w, d, c[2])
  R(g, 0, d, w, 1, c[0])
  R(g, 0, h - 2, w, 2, c[0])
  for (let i = 0; i < w; i += 5)
    R(g, i, 1 + hash(i, w) * (d - 2), 3, 0.5, mix(c[2], c[1], 0.6))
}
/** Doors side by side, with knobs. */
export function doors(
  g: Ctx,
  y: number,
  w: number,
  h: number,
  n: number,
  c: string[],
) {
  for (let i = 0; i < n; i++) {
    const x = (i * w) / n
    R(g, x + 1.5, y + 1.5, w / n - 3, h - 3, c[0])
    R(g, x + 2, y + 2, w / n - 4, h - 4, c[1])
    R(g, x + 2, y + 2, w / n - 4, 0.5, c[2])
    R(g, i % 2 ? x + 3 : x + w / n - 4, y + h / 2 - 1, 1, 2, '#e8cf86')
  }
}
export const legs = (g: Ctx, y: number, w: number, h: number, c: string) => {
  R(g, 1, y, 2.5, h, c)
  R(g, w - 3.5, y, 2.5, h, c)
}
export const WHITE = ['#b9bcc0', '#e4e6e6', '#f7f7f2']
export const STONE = ['#77777d', '#97979c', '#b6b6b8']
