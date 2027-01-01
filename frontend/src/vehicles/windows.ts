// Who sits behind glass is painted onto the windows of a model in a few cells. Here is
// worked out from them where the seat is and in which window the figure is seen best.

/** What a person behind the glass or in an open car is made of. */
export const PERSON = ['skin', 'hair', 'shirt', 'helmet']
/** The same for the second person in a vehicle. */
export const second = (material: string) => `${material}2`
const SECOND = PERSON.map(second)
/** Only people behind glass have these. */
const WINDOW = [
  ['hair', 'helmet'],
  ['hair2', 'helmet2'],
]

export const isGlass = (name: string) => name === 'glass' || name === 'glint'
export const isPerson = (name: string) =>
  PERSON.includes(name) || SECOND.includes(name)

/** The cells of a model, two per unit: along, across and up. */
export interface Cells {
  nx: number
  ny: number
  cells: Uint8Array
  names: string[]
}

/** Somebody behind glass: the place of the head from the middle, in half units. */
export interface Seat {
  /** Is it the second person? */
  second: boolean
  helmet: boolean
  x: number
  y: number
}

/** The seats on which somebody is painted onto the windows. */
export function seatsOf({ nx, ny, cells, names }: Cells): Seat[] {
  return [PERSON, SECOND].flatMap((people, i) => {
    const head = names.map(
      (name) => people.includes(name) && !name.startsWith('shirt'),
    )
    // In a boat people are part of the model, with locks instead of hair.
    if (!names.some((name) => WINDOW[i].includes(name))) return []
    const all: [u: number, v: number][] = []
    let left = Infinity,
      right = -Infinity,
      front = -Infinity
    for (let n = 0; n < cells.length; n++) {
      if (!head[cells[n]]) continue
      const u = n % nx,
        v = Math.floor(n / nx) % ny
      all.push([u, v])
      left = Math.min(left, v)
      right = Math.max(right, v)
      front = Math.max(front, u)
    }
    const mean = (list: number[]) =>
        list.reduce((sum, one) => sum + one, 0) / list.length,
      // How far in front is seen from the side, and how far across from the front.
      beside = all.filter(([, v]) => (i ? v >= right - 1 : v <= left + 1)),
      ahead = all.filter(([u]) => u >= front - 3)
    return [
      {
        second: !!i,
        helmet: names.includes(i ? 'helmet2' : 'helmet'),
        x: mean(beside.map(([u]) => u)) - nx / 2,
        y: mean(ahead.map(([, v]) => v)) - ny / 2,
      },
    ]
  })
}

/** So far from the seat a window may be, in half units: across and along. */
const ACROSS = 8
const ALONG = 9
/** From behind somebody is seen in the rear window only this far away. */
const REAR = 44
/** Fewer pixels than this of a window show nobody. */
const LEAST = 12
/** A face in the windscreen is worth more than one from the side. */
const FACE = 1.5

/**
 * The middle of the window in which somebody is seen best from a direction with the
 * cosine `c` and the sine `s`, in pixels of a picture that is `w` wide. `hit` is the
 * cell that each pixel shows, or -1.
 */
export function windowOf(
  { nx, ny, cells, names }: Cells,
  seat: Seat,
  hit: Int32Array,
  w: number,
  c: number,
  s: number,
): [x: number, y: number] | undefined {
  // Pixels, and the sums of their places: windscreen, side and rear window.
  const sums = [0, 1, 2].map(() => ({ n: 0, x: 0, y: 0 })),
    pane = names.map((name) => isGlass(name) || isPerson(name)),
    layer = nx * ny
  for (let o = 0; o < hit.length; o++) {
    const n = hit[o]
    if (n < 0 || !pane[cells[n]]) continue
    const u = n % nx,
      v = Math.floor((n % layer) / nx),
      x = u - nx / 2 - seat.x,
      y = v - ny / 2,
      // Beside it is nothing on the side that is seen.
      lateral =
        Math.abs(y) > 10 &&
        !(c > 0 ? v + 1 < ny && cells[n + nx] : v > 0 && cells[n - nx]),
      straight = !lateral && Math.abs(y - seat.y) < ACROSS,
      which =
        s > 0.15 && straight && x > 4 && !(u + 1 < nx && cells[n + 1])
          ? 0
          : lateral && Math.abs(x) < ALONG
            ? 1
            : s < -0.5 && straight && x < -8 && x > -REAR
              ? 2
              : -1
    if (which < 0) continue
    const sum = sums[which]
    sum.n++
    sum.x += o % w
    sum.y += Math.floor(o / w)
  }
  sums[0].n *= FACE
  const best = sums.reduce((a, b) => (b.n > a.n ? b : a)),
    n = best === sums[0] ? best.n / FACE : best.n
  return n < LEAST ? undefined : [best.x / n + 0.5, best.y / n + 0.5]
}
