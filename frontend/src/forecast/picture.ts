import { type Ctx, disc, mk, outline, R } from '../map/art'
import type { WeatherName } from '../map/weather'

function cloud(g: Ctx, y: number, light = '#e4ebf4', dark = '#b4c0d4') {
  disc(g, 7, 7 + y, 4, 3.5, light)
  disc(g, 12, 6 + y, 4.5, 4.5, light)
  R(g, 3, 7 + y, 14, 3.5, light)
  disc(g, 15.5, 8.5 + y, 2.5, 2, light)
  R(g, 4, 9.5 + y, 13, 1, dark)
}
function sun(g: Ctx, x: number, y: number, r: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    R(
      g,
      x - 0.75 + Math.cos(a) * (r + 2.5),
      y - 0.75 + Math.sin(a) * (r + 2.5),
      1.5,
      1.5,
      '#f0a83a',
    )
  }
  disc(g, x, y, r, r, '#ffd24a')
}
function drops(g: Ctx, count: number, long: number) {
  for (let i = 0; i < count; i++)
    R(g, 4 + (i * 12) / (count - 1), 11.5 + (i % 2), 1, long, '#4a8ad0')
}

function moon(g: Ctx, x: number, y: number, r: number) {
  disc(g, x, y, r, r, '#ffeeb0')
  // What is missing of the full moon.
  g.globalCompositeOperation = 'destination-out'
  disc(g, x + r * 0.6, y - r * 0.35, r * 0.85, r * 0.85, '#000')
  g.globalCompositeOperation = 'source-over'
}

const ICONS: Record<WeatherName, (g: Ctx, night: boolean) => void> = {
  sonne: (g, night) => (night ? moon(g, 10, 8, 6) : sun(g, 10, 8, 4)),
  wolken: (g, night) => {
    if (night) moon(g, 14, 5, 4)
    else sun(g, 14, 5, 2.5)
    cloud(g, 3)
  },
  niesel: (g) => {
    cloud(g, -1)
    drops(g, 4, 1)
  },
  regen: (g) => {
    cloud(g, -1, '#aebcd2', '#8494b0')
    drops(g, 5, 3)
  },
  gewitter: (g) => {
    cloud(g, -1, '#7a86a4', '#5a6484')
    for (const [x, y, w] of [
      [10, 8.5, 3],
      [9, 10, 3],
      [8, 11.5, 5],
      [10, 13, 2],
      [9.5, 14.5, 1.5],
    ])
      R(g, x, y, w, 1.5, '#ffd24a')
  },
  schnee: (g) => {
    cloud(g, -1)
    for (const [x, y] of [
      [4, 12],
      [8, 13.5],
      [12, 12],
      [15.5, 13.5],
    ])
      R(g, x, y, 1.5, 1.5, '#ffffff')
  },
}

/** A small picture of the weather; a clear sky has the moon at night. */
export function weatherPicture(kind: WeatherName, night = false) {
  const [c, g] = mk(20, 16)
  ICONS[kind](g, night)
  const picture = outline(c)
  picture.setAttribute('aria-hidden', 'true')
  return picture
}
