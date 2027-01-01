import { type Ctx, disc, hash, line, R } from './art'
import { type Big, edged } from './works'

// What children play on, as on the large playground of Uelzen. Everything is made of round
// wood and steel; `deep` metres of it stand on the ground.

const WOOD = ['#8a5a34', '#b07f4c', '#d0a06a'],
  STEEL = ['#7b8490', '#b4bcc6', '#e2e7ec'],
  BLUE = ['#25598c', '#3d82c4', '#7fb6e6'],
  RED = ['#96302a', '#cf4536', '#ec7a68'],
  SNOW = '#f4f8fc'

/** A round post from (x, y) down to the ground. */
function post(g: Ctx, x: number, y: number, h: number, sn = false) {
  R(g, x, y, 3, h, WOOD[1])
  R(g, x, y, 1, h, WOOD[2])
  R(g, x + 2, y, 1, h, WOOD[0])
  R(g, x, y, 3, 1, sn ? SNOW : WOOD[2])
}
function beam(g: Ctx, x: number, y: number, w: number, sn = false) {
  R(g, x, y, w, 3, WOOD[1])
  R(g, x, y, w, 1, sn ? SNOW : WOOD[2])
  R(g, x, y + 2, w, 1, WOOD[0])
}
const rope = (g: Ctx, x0: number, y0: number, x1: number, y1: number) =>
  line(g, x0, y0, x1, y1, 0.5, '#4a3a30')

/** A hut on stilts with ropes, a wall to climb and a roof. */
const tower = (sn: boolean) =>
  edged(70, 74, (g) => {
    for (const x of [22, 46]) post(g, x, 14, 50)
    // The net on the left and the ramp on the right
    for (let i = 0; i <= 4; i++) {
      rope(g, 22, 34 + i * 7, 2, 68 + i * 1.2)
      rope(g, 21 - i * 4.6, 38 + i * 7, 23, 68)
    }
    R(g, 0, 68, 4, 4, WOOD[0])
    for (let i = 0; i < 9; i++) {
      R(g, 50 + i * 2, 36 + i * 4, 6, 4, WOOD[i % 2 ? 1 : 2])
      if (i % 2)
        disc(g, 53 + i * 2, 38 + i * 4, 1, 1, [RED[1], BLUE[1]][(i >> 1) % 2])
    }
    R(g, 20, 34, 32, 4, WOOD[1])
    R(g, 20, 34, 32, 1, WOOD[2])
    R(g, 24, 20, 23, 14, '#4a3528')
    for (let x = 24; x < 47; x += 4) R(g, x, 24, 3, 10, WOOD[2])
    R(g, 24, 23, 23, 1, WOOD[0])
    for (let y = 0; y < 14; y++) {
      const w = 12 + y * 1.8
      R(g, 36 - w / 2, 2 + y, w, 1, sn ? SNOW : y % 4 === 3 ? RED[0] : RED[1])
    }
    R(g, 35, 0, 2, 3, RED[0])
    for (const x of [20, 44]) post(g, x, 20, 52, sn)
    for (let y = 42; y < 70; y += 6) {
      R(g, 29, y, 10, 1.5, WOOD[2])
      R(g, 29, y + 1.5, 10, 0.5, WOOD[0])
    }
    for (const x of [28, 39]) R(g, x, 38, 1, 34, '#4a3a30')
  })

/** A wide slide down a small mound */
const slide = (sn: boolean) =>
  edged(58, 52, (g) => {
    for (const x of [38, 50]) post(g, x, 4, 44, sn)
    for (let y = 14; y < 48; y += 6) R(g, 40, y, 12, 1.5, STEEL[1])
    R(g, 34, 14, 20, 3, WOOD[1])
    R(g, 34, 14, 20, 1, sn ? SNOW : WOOD[2])
    for (let i = 0; i <= 36; i += 0.5) {
      const y = 14 + Math.min(32, i * 0.96 + Math.sin((i / 36) * Math.PI) * 2)
      R(g, 36 - i, y - 3, 0.5, 2.5, BLUE[2])
      R(g, 36 - i, y - 0.5, 0.5, 7, sn ? SNOW : BLUE[1])
      R(g, 36 - i, y + 6, 0.5, 2, BLUE[0])
    }
    line(g, 32, 17, 8, 40, 1, sn ? '#ffffff' : BLUE[2])
    R(g, 38, 5, 14, 1.5, STEEL[1])
  })

/** Two swings on a frame of round wood */
const swings = (sn: boolean) =>
  edged(74, 52, (g) => {
    for (const x of [4, 68]) {
      line(g, x, 2, x - 4, 50, 3, WOOD[0])
      line(g, x, 2, x + 3, 50, 3, WOOD[1])
    }
    beam(g, 2, 1, 70, sn)
    for (const [x, c] of [
      [14, RED],
      [44, BLUE],
    ] as [number, string[]][]) {
      R(g, x, 4, 0.5, 34, STEEL[0])
      R(g, x + 14, 4, 0.5, 34, STEEL[0])
      R(g, x - 1, 38, 17, 3, c[1])
      R(g, x - 1, 38, 17, 1, sn ? SNOW : c[2])
    }
  })

/** A swing like a nest, for lying in */
const nest = (sn: boolean) =>
  edged(50, 48, (g) => {
    for (const x of [4, 44]) {
      line(g, x, 2, x - 4, 46, 3, WOOD[0])
      line(g, x, 2, x + 3, 46, 3, WOOD[1])
    }
    beam(g, 2, 1, 46, sn)
    for (const x of [15, 34]) rope(g, 25 + (x - 25) * 0.6, 4, x, 36)
    disc(g, 25, 38, 13, 5, BLUE[0])
    disc(g, 25, 37.5, 11, 3.5, sn ? SNOW : '#3a3f4a')
    for (let x = 16; x < 35; x += 3) R(g, x, 36, 0.5, 3, '#8a929e')
  })

const seesaw = (sn: boolean) =>
  edged(54, 24, (g) => {
    R(g, 24, 13, 6, 10, STEEL[0])
    R(g, 24, 13, 2, 10, STEEL[1])
    for (let x = 0; x < 54; x += 0.5) {
      const y = 6 + x * 0.19
      R(g, x, y, 0.5, 3, RED[1])
      R(g, x, y, 0.5, 1, sn ? SNOW : RED[2])
    }
    for (const [x, y] of [
      [8, 1],
      [44, 8],
    ]) {
      R(g, x, y, 1, 7, STEEL[0])
      R(g, x - 1.5, y, 4, 1, STEEL[1])
    }
  })

/** A round floor that turns, with rails to hold on to */
const carousel = (sn: boolean) =>
  edged(40, 32, (g) => {
    disc(g, 20, 23, 19, 8, '#3a4a58')
    disc(g, 20, 21, 19, 8, BLUE[1])
    disc(g, 20, 20.5, 17, 6.5, sn ? SNOW : BLUE[2])
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      line(
        g,
        20,
        20.5,
        20 + Math.cos(a) * 16,
        20.5 + Math.sin(a) * 6,
        0.5,
        BLUE[1],
      )
    }
    R(g, 19, 3, 2, 18, STEEL[1])
    for (const x of [6, 33]) R(g, x, 9, 1, 12, STEEL[0])
    R(g, 6, 9, 28, 1, STEEL[1])
    disc(g, 20, 4, 5, 2, STEEL[2])
    disc(g, 20, 4, 3.5, 1, STEEL[0])
  })

/** A little horse on a spring */
const rocker = (sn: boolean) =>
  edged(20, 22, (g) => {
    for (let y = 14; y < 21; y += 2) R(g, 7, y, 6, 1, STEEL[y % 4 ? 0 : 1])
    R(g, 3, 8, 13, 6, RED[1])
    R(g, 3, 8, 13, 1, sn ? SNOW : RED[2])
    R(g, 13, 2, 5, 8, RED[1])
    R(g, 16, 4, 4, 3, RED[2])
    R(g, 12, 2, 2, 6, '#f2d22e')
    R(g, 15, 4, 1, 1, '#2f2a2c')
    R(g, 10, 5, 5, 1, STEEL[2])
    R(g, 1, 9, 2, 5, '#f2d22e')
  })

/** Wooden channels with a pump, for playing with water */
const water = (sn: boolean) =>
  edged(66, 32, (g) => {
    for (const [x, y, w] of [
      [26, 6, 34],
      [4, 15, 30],
    ]) {
      for (const at of [x + 3, x + w - 6]) post(g, at, y + 4, 26 - y)
      R(g, x, y, w, 7, WOOD[1])
      R(g, x, y, w, 1, WOOD[2])
      R(g, x, y + 6, w, 1, WOOD[0])
      R(g, x + 1, y + 1.5, w - 2, 3, sn ? '#cfe4f2' : '#5aa6d8')
      for (let i = 2; i < w - 3; i += 4)
        if (hash(x, i) < 0.6) R(g, x + i, y + 2, 2, 0.5, '#c6e6f8')
    }
    R(g, 27, 12, 2, 5, sn ? '#cfe4f2' : '#8cc8ec')
    R(g, 58, 2, 4, 28, '#3f7a52')
    R(g, 58, 2, 1.5, 28, '#64a878')
    R(g, 53, 5, 6, 2, '#3f7a52')
    line(g, 61, 4, 65, 14, 1.5, STEEL[0])
  })

type Draw = (sn: boolean) => Big
const play = (
  solid: [number, number],
  reach: [number, number],
  draw: Draw,
) => ({
  solid,
  reach,
  draw: (season: string) => draw(season === 'winter'),
})

export const PLAY = {
  play_tower: play([4.2, 1.4], [42, 82], tower),
  play_slide: play([3.5, 1.2], [36, 60], slide),
  play_swings: play([4.6, 0.8], [44, 60], swings),
  play_nest: play([3, 0.8], [32, 56], nest),
  play_seesaw: play([3.3, 0.6], [34, 32], seesaw),
  play_carousel: play([2.4, 1.8], [26, 40], carousel),
  play_rocker: play([1, 0.6], [16, 30], rocker),
  play_water: play([4, 1], [40, 40], water),
}
