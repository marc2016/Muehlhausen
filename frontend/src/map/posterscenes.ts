import { tentPart } from '../camp/art'
import { dishIcon, foodIcon, pumpkin } from '../camp/food'
import { bouquetIcon } from '../flowers/bouquet'
import { drawBall } from '../football/look'
import { flyingKite } from '../gear/look'
import { PASSENGER } from '../vehicles/train'
import { type Kind, KINDS } from '../vehicles/kinds'
import { type Model, paint } from '../vehicles/model'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  mix,
  R,
  tree,
} from './art'
import { cow, COWS, horse, HORSES } from './creatures'

// What the advertising posters show when one stands close to them.

/** The size of a picture. */
const W = 72,
  H = 60

interface Large {
  title: string
  text: string
  /** Who invites, or where it is. */
  where: string
  scene: (g: Ctx) => void
}

/** A sky in steps, from the top down to a height. */
function sky(g: Ctx, top: string, low: string, to: number) {
  for (let i = 0; i < 6; i++)
    R(g, 0, (i * to) / 6, W, to / 6 + 1, mix(top, low, i / 5))
}
/** Round hills along the horizon. */
function hills(g: Ctx, y: number, high: number, colour: string, seed: number) {
  for (let x = 0; x < W; x += 0.5) {
    const up =
      (Math.sin(x / 11 + seed) + Math.sin(x / 6 + seed * 2) * 0.4 + 1.4) *
      high *
      0.36
    R(g, x, y - up, 0.5, H, colour)
  }
}
function cloud(g: Ctx, x: number, y: number, c = '#ffffff') {
  disc(g, x, y, 5, 3, c)
  disc(g, x + 6, y - 2, 6, 4, c)
  disc(g, x + 12, y, 5, 3, c)
  R(g, x - 3, y, 18, 3, c)
}
function sun(g: Ctx, x: number, y: number, c = '#ffe27a') {
  disc(g, x, y, 8, 8, mix(c, '#ffffff', 0.5))
  disc(g, x, y, 6, 6, c)
}
/** Blades of grass and flowers on a meadow. */
function meadow(g: Ctx, y: number, green: string, flowers: string[] = []) {
  R(g, 0, y, W, H - y, green)
  for (let i = 0; i < 70; i++) {
    const x = hash(i, 1, 517) * W,
      at = y + 1 + hash(i, 2, 517) * (H - y - 3)
    R(g, x, at, 0.5, 2, mix(green, i % 2 ? '#1f5a2c' : '#ffffff', 0.25))
    if (flowers.length && i % 4 === 0)
      R(g, x, at, 1.5, 1.5, flowers[(i / 4) % flowers.length])
  }
}
function water(g: Ctx, y: number, c = '#3a96c8') {
  R(g, 0, y, W, H - y, c)
  for (let i = 0; i < 26; i++)
    R(
      g,
      hash(i, 3, 517) * W,
      y + 1 + hash(i, 4, 517) * (H - y - 2),
      3 + hash(i, 5, 517) * 6,
      0.5,
      mix(c, '#ffffff', 0.5),
    )
}
/** Puts a picture with its feet in the middle at a place. */
const stand = (g: Ctx, c: Canvas, x: number, y: number, size = 1) =>
  g.drawImage(c, x - (c.w * size) / 2, y - c.h * size, c.w * size, c.h * size)
/** A pumpkin with a face, its middle at a place. */
function lantern(g: Ctx, x: number, y: number, size: number) {
  g.save()
  g.translate(x, y)
  g.scale(size, size)
  pumpkin(g, 0, 0, true)
  g.restore()
}
/** Puts a vehicle that goes to the right on its wheels at a place, without the free edge around it. */
function vehicle(
  g: Ctx,
  { model, colours }: { model: Model; colours: Parameters<typeof paint>[2] },
  x: number,
  y: number,
  wide: number,
) {
  const c = paint(model, 0, colours, 'body').canvas,
    { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
  let left = c.width,
    right = 0,
    top = c.height,
    low = 0
  for (let j = 0; j < c.height; j++)
    for (let i = 0; i < c.width; i++)
      if (data[(j * c.width + i) * 4 + 3]) {
        left = Math.min(left, i)
        right = Math.max(right, i + 1)
        top = Math.min(top, j)
        low = Math.max(low, j + 1)
      }
  const w = right - left,
    h = low - top,
    high = (wide * h) / w
  disc(g, x, y - 1, wide / 2, 2, 'rgba(20,20,50,.3)')
  g.drawImage(c, left, top, w, h, x - wide / 2, y - high, wide, high)
}
const made = (kind: keyof typeof KINDS, colour = 0) => {
  const { empty, colours }: Kind = KINDS[kind]
  return { model: empty, colours: colours[colour] }
}
function street(g: Ctx, y: number) {
  R(g, 0, y, W, H - y, '#67656d')
  R(g, 0, y, W, 1.5, '#c5c0b6')
  for (let x = 2; x < W; x += 16) R(g, x, H - 4, 9, 1, '#f4f0e6')
}
function planks(g: Ctx, y: number, c: string) {
  R(g, 0, y, W, H - y, c)
  for (let at = y; at < H; at += 5) R(g, 0, at, W, 0.5, mix(c, '#000000', 0.3))
  R(g, 0, y, W, 1, mix(c, '#ffffff', 0.35))
}
function snowfall(g: Ctx) {
  for (let i = 0; i < 46; i++)
    R(g, hash(i, 6, 517) * W, hash(i, 7, 517) * 44, 1, 1, '#ffffff')
}
function firs(g: Ctx, y: number) {
  for (const [x, size] of [
    [7, 0.5],
    [64, 0.6],
    [52, 0.4],
  ])
    stand(g, tree('winter', 'tanne', 1), x, y, size)
}

/** By the names of the posters. */
export const LARGE: Record<string, Large> = {
  shop: {
    title: 'Frisch eingekauft',
    text: 'Äpfel, Brot, Käse und was sonst noch fehlt.',
    where: 'Dorfladen Höltermann',
    scene(g) {
      R(g, 0, 0, W, H, '#f6dfa8')
      for (let x = 0; x < W; x += 12) R(g, x, 0, 6, 9, '#c8382c')
      for (let x = 6; x < W; x += 12) R(g, x, 0, 6, 9, '#fff8ea')
      R(g, 0, 9, W, 1, '#b08a50')
      planks(g, 44, '#a87442')
      stand(g, foodIcon('bread'), 15, 47, 1.5)
      stand(g, foodIcon('cheese'), 57, 47, 1.5)
      stand(g, foodIcon('apples'), 36, 50, 2)
    },
  },
  brewery: {
    title: 'Selbst gebraut',
    text: 'Hopfen, Malz, gutes Wasser und etwas Geduld.',
    where: 'Brauerei im Dorf',
    scene(g) {
      R(g, 0, 0, W, H, '#1f5a3a')
      for (let i = 0; i < 9; i++) disc(g, 4 + i * 8, 2, 4, 3, '#2f7a4a')
      planks(g, 46, '#7a4a2a')
      stand(g, foodIcon('hops'), 9, 53, 1.1)
      stand(g, foodIcon('barley'), 63, 53, 1.1)
      stand(g, foodIcon('lager'), 27, 53, 1.7)
      stand(g, foodIcon('darkBeer'), 47, 53, 1.7)
    },
  },
  farm: {
    title: 'Milch vom Hof',
    text: 'Frisch von unseren Kühen, direkt nebenan.',
    where: 'Milchhof',
    scene(g) {
      sky(g, '#6fbce6', '#d8f0fa', 34)
      cloud(g, 10, 10)
      cloud(g, 46, 15)
      hills(g, 34, 8, '#8cc46a', 2)
      meadow(g, 36, '#62b04a', ['#ffffff', '#ffd23c'])
      stand(g, cow(COWS[1], 1, 0, true), 16, 42, 0.5)
      stand(g, cow(COWS[0], 2, 0, false), 40, 57, 1.15)
      stand(g, foodIcon('milk'), 64, 58, 0.9)
    },
  },
  mill: {
    title: 'Am Mühlrad',
    text: 'Setz dich dazu und hör dem Wasser zu.',
    where: 'Am Mühlbach',
    scene(g) {
      sky(g, '#8fcbe8', '#f4ecd0', 30)
      hills(g, 32, 9, '#7ab85a', 4)
      R(g, 0, 12, 34, 38, '#f2ead8')
      for (const x of [0, 10, 21, 32]) R(g, x, 12, 2, 38, '#6a4128')
      for (const y of [12, 26, 40]) R(g, 0, y, 34, 2, '#6a4128')
      for (let y = 0; y < 12; y += 2)
        R(g, 0, y, 28 + y * 0.7, 2, y % 4 ? '#a8452f' : '#8f3826')
      R(g, 13, 30, 7, 8, '#7fc0dc')
      R(g, 16, 30, 1, 8, '#6a4128')
      water(g, 49)
      disc(g, 46, 37, 17, 17, '#5f3420')
      disc(g, 46, 37, 14, 14, '#c9dcc0')
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          x = 46 + Math.cos(a) * 16,
          y = 37 + Math.sin(a) * 16
        line(g, 46, 37, x, y, 1, '#7a4a2a')
        R(g, x - 1.5, y - 1.5, 3, 3, '#8f5a34')
      }
      disc(g, 46, 37, 3, 3, '#3c2418')
      water(g, 51)
      for (let i = 0; i < 16; i++)
        R(g, 32 + hash(i, 8) * 30, 49 + hash(i, 9) * 4, 2, 1, '#ffffff')
    },
  },
  train: {
    title: 'Bitte einsteigen!',
    text: 'Einmal mit der Bahn ums Dorf.',
    where: 'Bahnhof Mühlhausen',
    scene(g) {
      sky(g, '#ffd23c', '#fff3c0', 34)
      hills(g, 34, 9, '#8cbc5a', 1)
      meadow(g, 38, '#6fae4a')
      R(g, 0, 48, W, 6, '#8a8078')
      vehicle(g, PASSENGER[0], 36, 54, 70)
    },
  },
  football: {
    title: 'Wer spielt mit?',
    text: 'Ball schnappen und ab aufs Tor.',
    where: 'Fußballplatz',
    scene(g) {
      sky(g, '#7cc4ea', '#dff2fa', 26)
      for (let i = 0; i < 8; i++)
        R(g, 0, 26 + i * 4.5, W, 4.5, i % 2 ? '#4a9a45' : '#57aa50')
      R(g, 0, 40, W, 1, '#f4f8ee')
      for (let x = 15; x < 58; x += 3) R(g, x, 9, 0.5, 23, '#ffffff99')
      for (let y = 10; y < 32; y += 3) R(g, 15, y, 43, 0.5, '#ffffff99')
      for (const [x, y, w, h] of [
        [14, 7, 2, 26],
        [57, 7, 2, 26],
        [14, 7, 45, 2],
      ])
        R(g, x, y, w, h, '#ffffff')
      disc(g, 36, 55, 9, 2, 'rgba(20,50,20,.35)')
      g.save()
      g.translate(28, 38)
      g.scale(3.4, 3.4)
      drawBall(g, 0, 0, 0)
      g.restore()
    },
  },
  boats: {
    title: 'Leinen los!',
    text: 'Treten, rudern oder segeln, wie du magst.',
    where: 'Bootsverleih am See',
    scene(g) {
      sky(g, '#6fc0ea', '#e4f6fb', 24)
      sun(g, 60, 9)
      cloud(g, 8, 11)
      hills(g, 24, 7, '#6aa85a', 3)
      water(g, 25)
      vehicle(g, made('swan'), 56, 38, 18)
      vehicle(g, made('sailboat'), 30, 55, 40)
      for (let i = 0; i < 27; i += 0.5) {
        R(g, 33 - i * 0.7, 5 + i, i * 0.7, 0.5, '#fffaf0')
        R(g, 35, 7 + i, i * 0.45, 0.5, i % 8 < 4 ? '#e8604a' : '#fffaf0')
      }
    },
  },
  flowers: {
    title: 'Blumen!',
    text: 'Pflück einen Strauß für jemanden, den du magst.',
    where: 'Auf allen Wiesen',
    scene(g) {
      sky(g, '#ffd6e4', '#fff6f0', H)
      meadow(g, 46, '#7cc05a', ['#e8447a', '#ffd23c', '#8a5ac8', '#ffffff'])
      stand(
        g,
        bouquetIcon(['poppy', 'cornflower', 'daisy', 'buttercup', 'poppy']),
        36,
        57,
        2.8,
      )
    },
  },
  swimming: {
    title: 'Ab ins Wasser!',
    text: 'Der See ist warm genug. Meistens.',
    where: 'Am See',
    scene(g) {
      sky(g, '#ffe27a', '#fff6d0', 22)
      sun(g, 54, 11, '#ff9a3c')
      hills(g, 22, 6, '#6aa85a', 5)
      water(g, 23, '#3aa8d4')
      for (let x = 0; x < W; x += 0.5)
        R(g, x, 52 + Math.sin(x / 9) * 2, 0.5, 12, '#f0d79a')
      disc(g, 30, 40, 15, 9, '#fffaf0')
      for (const [x, y] of [
        [15, 37],
        [39, 37],
        [27, 31],
        [27, 45],
      ])
        R(g, x, y, 6, 4, '#e0483a')
      disc(g, 30, 39, 8, 4.5, '#3aa8d4')
      R(g, 25, 38, 7, 0.5, '#bfe8f6')
    },
  },
  pumpkins: {
    title: 'Kürbiszeit',
    text: 'Zum Schnitzen oder für die Suppe.',
    where: 'Dorfladen Höltermann',
    scene(g) {
      sky(g, '#3c2a5a', '#d8743c', 40)
      disc(g, 56, 12, 7, 7, '#ffe9b0')
      hills(g, 40, 7, '#4a2c3c', 2)
      meadow(g, 43, '#6a5a2c', ['#e8903c', '#c8502c'])
      lantern(g, 13, 46, 1.2)
      lantern(g, 61, 48, 1.2)
      lantern(g, 36, 43, 2.3)
    },
  },
  sledging: {
    title: 'Ab auf die Piste!',
    text: 'Schlitten mitbringen und gut festhalten.',
    where: 'Rodelhang am Mühlhauser Berg',
    scene(g) {
      sky(g, '#3f7fc0', '#cfe6f6', 40)
      hills(g, 30, 8, '#b4cce2', 2)
      firs(g, 34)
      for (let x = 0; x < W; x += 0.5)
        R(g, x, 26 + x * 0.36, 0.5, H, x % 9 < 0.5 ? '#dce9f5' : '#f6fafe')
      g.save()
      g.translate(34, 38)
      g.rotate(0.34)
      R(g, -14, 1, 27, 2, '#a8683a')
      R(g, -12, 3, 1.5, 4, '#8a5230')
      R(g, 7, 3, 1.5, 4, '#8a5230')
      R(g, -15, 7, 30, 1, '#8a96a8')
      R(g, -8, -12, 9, 13, '#d2432f')
      R(g, -8, -3, 18, 4, '#2f4a7a')
      R(g, 8, -4, 4, 6, '#3a2620')
      R(g, -1, -10, 11, 3, '#d2432f')
      R(g, 9, -10, 3, 3, '#ffd23c')
      disc(g, -3, -17, 5, 5, '#f4c8a0')
      R(g, -8, -23, 10, 5, '#ffd23c')
      R(g, -4, -25, 3, 2, '#ffffff')
      R(g, 0, -18, 1, 1.5, '#2b1a24')
      R(g, -9, -12, 10, 2.5, '#ffd23c')
      R(g, -17, -12, 9, 2, '#ffd23c')
      g.restore()
      snowfall(g)
    },
  },
  cocoa: {
    title: 'Heißer Kakao',
    text: 'Macht kalte Hände warm.',
    where: 'Kakaohütte am See',
    scene(g) {
      sky(g, '#5a7ab0', '#e8d8d8', 36)
      firs(g, 38)
      R(g, 0, 36, W, H, '#eef4fb')
      snowfall(g)
      planks(g, 50, '#8a5230')
      stand(g, dishIcon('hotCocoa'), 36, 56, 2.5)
    },
  },
  pizza: {
    title: 'Heiß aus dem Ofen',
    text: 'Hier essen oder nach Hause bringen lassen.',
    where: 'Pizzeria',
    scene(g) {
      for (let y = 0; y < H; y += 6)
        for (let x = 0; x < W; x += 6)
          R(g, x, y, 6, 6, (x + y) % 12 ? '#d2432f' : '#fff6e6')
      disc(g, 36, 31, 30, 25, '#fffdf6')
      disc(g, 36, 31, 28, 23, '#e2e6ea')
      stand(g, foodIcon('salamiPizza'), 36, 55, 3)
    },
  },
  taxi: {
    title: 'Müde Füße?',
    text: 'Ruf ein Taxi mit deinem Handy.',
    where: 'Taxi, im ganzen Dorf',
    scene(g) {
      sky(g, '#1c2450', '#6a5a9a', 40)
      for (let i = 0; i < 30; i++)
        R(g, hash(i, 11) * W, hash(i, 12) * 22, 0.5, 0.5, '#fff6c8')
      disc(g, 12, 10, 5, 5, '#fff3c0')
      hills(g, 32, 8, '#2c2c50', 3)
      for (const [x, w, h] of [
        [2, 15, 13],
        [20, 13, 10],
        [52, 17, 14],
      ]) {
        R(g, x, 37 - h, w, h, '#4a4468')
        for (let i = 0; i < 4; i++)
          R(g, x - 1 + i, 36 - h - i, w + 2 - i * 2, 1, '#35304e')
        R(g, x + 3, 40 - h, 2.5, 3, '#ffd978')
        R(g, x + w - 6, 40 - h, 2.5, 3, '#ffd978')
      }
      street(g, 37)
      vehicle(g, made('taxi'), 36, 54, 50)
    },
  },
  bus: {
    title: 'Fahr mit!',
    text: 'Mit dem Bus kommst du überall hin.',
    where: 'An jeder Haltestelle',
    scene(g) {
      sky(g, '#8fd0ee', '#eef8fb', 32)
      cloud(g, 42, 10)
      hills(g, 32, 9, '#8cc46a', 1)
      street(g, 34)
      R(g, 7, 12, 1.5, 26, '#9aa0a8')
      disc(g, 7.5, 10, 6, 6, '#2f7d3c')
      disc(g, 7.5, 10, 4.5, 4.5, '#ffd21f')
      R(g, 5.5, 7.5, 1, 5.5, '#2f7d3c')
      R(g, 9, 7.5, 1, 5.5, '#2f7d3c')
      R(g, 6, 10, 3, 1, '#2f7d3c')
      vehicle(g, made('bus'), 38, 54, 64)
    },
  },
  bowling: {
    title: 'Alle neune!',
    text: 'Kegelabend. Anfänger sind willkommen.',
    where: 'Kneipe, unten im Keller',
    scene(g) {
      R(g, 0, 0, W, H, '#4a2c20')
      R(g, 0, 0, W, 8, '#35201a')
      for (let y = 18; y < H; y++) {
        const wide = 20 + (y - 18) * 0.7
        R(g, 36 - wide, y, wide * 2, 1, y % 6 ? '#d8a468' : '#c89458')
      }
      const pin = (x: number, y: number) => {
        disc(g, x, y - 5, 3, 5.5, '#fffaf0')
        R(g, x - 1, y - 15, 2.5, 6, '#fffaf0')
        disc(g, x, y - 16, 2, 2.5, '#fffaf0')
        R(g, x - 1, y - 12, 2.5, 1, '#d2342c')
        R(g, x + 1, y - 8, 1, 6, '#d8ccb8')
      }
      for (const [row, y] of [
        [1, 22],
        [2, 26],
        [3, 30],
        [2, 34],
        [1, 38],
      ])
        for (let i = 0; i < row; i++) pin(36 + (i - (row - 1) / 2) * 13, y)
      disc(g, 52, 52, 7.5, 7, '#20386c')
      disc(g, 51, 51, 6, 5.5, '#2f5aa8')
      R(g, 48, 47, 2, 2, '#a9d0ff')
    },
  },
  carriage: {
    title: 'Eine Runde Kutsche',
    text: 'Ganz gemütlich durch Dorf und Felder.',
    where: 'Kutschen in Mühlhausen',
    scene(g) {
      sky(g, '#8fcbe8', '#f6f0d0', 32)
      hills(g, 32, 9, '#a4c866', 5)
      meadow(g, 35, '#86b64c', ['#ffffff', '#e8503a'])
      R(g, 0, 47, W, 8, '#c8a878')
      vehicle(g, made('landau', 1), 19, 54, 36)
      stand(g, horse(HORSES[0], 2, 1, false), 54, 55, 0.72)
    },
  },
  camping: {
    title: 'Unter Sternen',
    text: 'Zelt aufschlagen, Feuer machen, Würstchen rösten.',
    where: 'Auf jeder Wiese',
    scene(g) {
      sky(g, '#141c44', '#4a5a98', 40)
      for (let i = 0; i < 50; i++)
        R(g, hash(i, 13) * W, hash(i, 14) * 32, i % 5 ? 0.5 : 1, 0.5, '#ffffff')
      disc(g, 60, 9, 5, 5, '#fff3c0')
      disc(g, 62, 8, 4, 4, '#202a5a')
      hills(g, 40, 8, '#1f3a3c', 2)
      meadow(g, 42, '#2f5f3c')
      stand(g, tentPart(0, '#e8903c', true).c, 28, 57, 0.95)
      disc(g, 61, 54, 7, 3, '#ffb04a55')
      disc(g, 61, 51, 2.5, 4, '#e8602c')
      disc(g, 61, 52, 1.5, 2.5, '#ffd23c')
      line(g, 57, 56, 65, 54, 1.5, '#6a4128')
      line(g, 57, 54, 65, 56, 1.5, '#8a5a34')
    },
  },
  kites: {
    title: 'Der Wind ist da!',
    text: 'Drachen raus und laufen, so schnell du kannst.',
    where: 'Auf dem Mühlhauser Berg',
    scene(g) {
      sky(g, '#6ab4e0', '#e4f2f4', 46)
      cloud(g, 4, 13)
      cloud(g, 52, 24)
      hills(g, 48, 10, '#d8a83c', 3)
      hills(g, 56, 9, '#b8862c', 1)
      stand(g, flyingKite(0), 38, 49, 0.85)
      stand(g, flyingKite(1), 63, 24, 0.35)
    },
  },
}

const drawn = new Map<string, Canvas>()

/** The picture on a poster. */
export function scene(name: string): Canvas {
  let c = drawn.get(name)
  if (!c) {
    const [d, g] = mk(W, H)
    ;(g as CanvasRenderingContext2D).imageSmoothingEnabled = false
    LARGE[name].scene(g)
    drawn.set(name, (c = d))
  }
  return c
}
