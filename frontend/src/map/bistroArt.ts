import { disc, R } from './art'
import { CREAM, front, OAK } from './marketShops'
import { LINE } from './shop'

/**
 * The front of the large restaurant. It stands apart from the room, whose guests need the map,
 * as the map itself needs the fronts.
 */

export const RED = ['#6e1f22', '#94302f', '#b8443e', '#d8685a'],
  BRASS = ['#8a6a2a', '#d8a53a', '#ffe08a']

export const bistroFront = front({
  sign: 'CAFÉ SONDERAUSGABE',
  band: '#3a2224',
  ink: '#ffe08a',
  frame: '#5a3428',
  stripes: [RED[2], CREAM],
  display(g, x, y, w) {
    // Tables at the window, each below its lamp
    for (let at = x + 8; at < x + w - 4; at += 15) {
      R(g, at - 0.5, y - 13, 0.5, 2, LINE)
      R(g, at - 2, y - 11, 4, 1.5, RED[1])
      R(g, at - 1, y - 9.5, 2, 0.5, '#fff6d0')
      R(g, at - 4, y - 3.5, 8, 1, OAK[2])
      R(g, at - 0.5, y - 2.5, 1, 2.5, OAK[0])
      for (const side of [-6, 5]) {
        R(g, at + side, y - 5, 1, 5, RED[0])
        R(g, at + (side < 0 ? side : side - 2), y - 2.5, 3, 1, RED[1])
      }
      R(g, at - 2.5, y - 5, 1.5, 1.5, '#fff')
      R(g, at + 1, y - 5.5, 1.5, 2, BRASS[1])
    }
    R(g, x, y - 1, w, 1, OAK[1])
  },
  outside(g, x, y, w) {
    // Lamps of brass beside the door, and box trees at both ends
    for (const at of [x + w / 2 - 10.5, x + w / 2 + 9.5]) {
      R(g, at, y - 17, 1.5, 3, BRASS[2])
      R(g, at - 0.5, y - 18, 2.5, 1, BRASS[0])
    }
    for (const at of [x + 5, x + w - 5]) {
      R(g, at - 3, y - 4, 6, 4, '#3a2224')
      R(g, at - 3, y - 4, 6, 0.5, BRASS[1])
      disc(g, at, y - 7, 3.5, 3.5, '#3c7a34')
      disc(g, at - 1, y - 8, 1.5, 1.5, '#5fae45')
    }
  },
})
