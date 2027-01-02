import { type Canvas, type Ctx, disc, mk, outline, R } from './art'
import { row, sign, text, wide } from './shop'
import { awning, hatch } from './sports'
import { clock } from './station'
import { type Big, edged } from './works'

// What makes a station busy: the kiosk in its tunnel, machines for tickets, boards with the
// next train, and clocks that run. All of it is invented.

const INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  CREAM = '#fff8ea',
  STEEL = ['#5f656e', '#8a919c', '#c9ced6'],
  BLUE = ['#16305e', '#234a8c', '#3f6fb8'],
  AMBER = '#ffd24a',
  OFF = '#b8871f'

/** Who sells coffee and rolls in the tunnel. */
const BAKER = {
  skin: '#e2a880',
  hair: '#3a2420',
  hl: '#5f4034',
  shirt: '#f2e6cf',
  pants: '#4a4d55',
  shoe: '#2a2420',
  apron: true,
  cut: 'bun',
} as const

const kiosk = () =>
  edged(34, 50, (g) => {
    hatch(g, 30, 50, BAKER)
    // Rolls in a basket, a cake, and the pot with coffee
    row(g, ['pretzel', 'buns', 'cherryCake'], 4, 39, 22, 6)
    R(g, 26, 32, 5, 7, STEEL[1])
    R(g, 26, 32, 5, 1, STEEL[2])
    R(g, 27, 36, 2, 3, CREAM)
    R(g, 5, 41, 13, 7, '#2f3b34')
    for (const y of [42.5, 44.5, 46]) {
      R(g, 6.5, y, 6, 0.5, CREAM)
      R(g, 14.5, y, 2, 0.5, AMBER)
    }
    awning(g, 0, 15, 34, false, '#c8632f')
    R(g, 1, 6, 32, 9, '#7a4a34')
    put(g, sign('KIOSK', '#c8632f'), 3, 2)
    // A lamp under its roof
    R(g, 15, 22, 5, 1, '#fff3c4')
  })
const put = (g: Ctx, c: Canvas, x: number, y: number) =>
  g.drawImage(c, x, y, c.w, c.h)

const machine = (sn: boolean) =>
  edged(14, 30, (g) => {
    R(g, 0, 1, 14, 28, BLUE[1])
    R(g, 0, 1, 1.5, 28, BLUE[2])
    R(g, 12.5, 1, 1.5, 28, BLUE[0])
    R(g, 0, 0, 14, 2, sn ? SNOW : BLUE[2])
    R(g, 1.5, 3, 11, 4, '#c8322a')
    R(g, 3, 4.5, 8, 1, CREAM)
    R(g, 2.5, 9, 9, 7, INK)
    R(g, 3, 9.5, 8, 6, '#a8dcec')
    R(g, 3.5, 10.5, 5, 0.5, BLUE[1])
    R(g, 3.5, 12, 6, 0.5, BLUE[1])
    R(g, 3.5, 13.5, 3, 1, '#5fae6a')
    for (const x of [3, 5, 7]) R(g, x, 18, 1, 1, CREAM)
    R(g, 10, 17.5, 1, 3, INK)
    R(g, 2.5, 22, 9, 4, INK)
    R(g, 5, 24, 4, 1.5, '#f2c87a')
    R(g, 0, 28, 14, 2, STEEL[0])
  })

/**
 * The size of a board, and how far its screen reaches down. It hangs so high that one
 * sees those who wait behind it.
 */
const BOARD = { w: 62, h: 72, screen: 26 }

/** What a board shows: two lines below the number of its platform. */
export interface Shown {
  track: number
  to: string
  when: string
}

/** A board with the next train, on two posts. Without a train it is dark. */
export const trainBoard = (sn: boolean, shown?: Shown): Big =>
  edged(BOARD.w, BOARD.h, (g) => {
    const { w, h, screen } = BOARD
    for (const x of [7, w - 10]) {
      R(g, x, screen, 3, h - screen, STEEL[0])
      R(g, x, screen, 1, h - screen, STEEL[2])
      R(g, x - 1, h - 3, 5, 3, STEEL[0])
    }
    R(g, 0, 0, w, screen, BLUE[1])
    R(g, 0, 0, w, 1.5, sn ? SNOW : BLUE[2])
    R(g, 2, 9, w - 4, screen - 11, '#151a26')
    text(g, shown ? `GLEIS ${shown.track}` : 'ABFAHRT', 3, 3, CREAM)
    // The loudspeaker for the announcements
    for (let y = 3; y < 8; y += 1.5) R(g, w - 10, y, 7, 0.5, BLUE[0])
    if (!shown) return
    text(g, shown.to, Math.round(w / 2 - wide(shown.to) / 2), 11, AMBER)
    text(g, shown.when, Math.round(w / 2 - wide(shown.when) / 2), 18, CREAM)
  })

/** The clock of a platform at this time of day, in hours. */
export function stationClock(sn: boolean, hours: number): Big {
  const [c, g] = mk(17, 48)
  R(g, 7, 14, 2, 34, STEEL[0])
  R(g, 7, 14, 0.5, 34, '#9aa0a8')
  clock(g, 7.5, 7.5, 6.5, hours)
  if (sn) R(g, 4, 0, 8, 1, '#fff')
  // As the other things on platforms in `map.ts`
  return { c: outline(c, '#2f2a20'), dx: 9 }
}

/** A suitcase on wheels; x is its middle and y the ground. */
export function suitcase(g: Ctx, x: number, y: number, colour: string) {
  R(g, x - 1.5, y - 13, 0.5, 5, STEEL[1])
  R(g, x + 1, y - 13, 0.5, 5, STEEL[1])
  R(g, x - 2, y - 13.5, 4, 1, STEEL[0])
  R(g, x - 4, y - 9.5, 8, 9, INK)
  R(g, x - 3.5, y - 9, 7, 8, colour)
  R(g, x - 3.5, y - 9, 7, 1, 'rgba(255,255,255,.35)')
  R(g, x - 1.5, y - 8, 0.5, 7, 'rgba(0,0,0,.25)')
  R(g, x + 1, y - 8, 0.5, 7, 'rgba(0,0,0,.25)')
  for (const at of [-2.5, 2.5]) disc(g, x + at, y - 0.5, 0.5, 0.5, OFF)
}

/** Kinds of things on the map, see `YARD`. */
export const STATION_THINGS = {
  tunnel_kiosk: {
    solid: [1.9, 1.4] as [number, number],
    reach: [20, 54] as [number, number],
    draw: kiosk,
  },
  ticket_machine: {
    solid: [0.9, 0.8] as [number, number],
    reach: [10, 34] as [number, number],
    draw: (season: string) => machine(season === 'winter'),
  },
  train_board: {
    solid: [3.6, 0.4] as [number, number],
    reach: [34, 76] as [number, number],
    draw: (season: string) => trainBoard(season === 'winter'),
  },
}
