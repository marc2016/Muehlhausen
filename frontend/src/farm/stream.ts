import type { GameObjects } from 'phaser'

import { PX } from '../map/zoom'
import type { Crop } from './fields'
import type { Stream } from './harvest'

const TONES: Record<Crop, [number, number]> = {
  grain: [0xefcb62, 0xb88a30],
  maize: [0x8cc152, 0x4f8230],
  beets: [0xd9b08a, 0x7a5232],
  grass: [0x8cc152, 0x4f8230],
  straw: [0xf0d88a, 0xb89a4a],
}
const GRAINS = 44

/** What a harvester throws over in a high arc. */
export function drawStreams(
  g: GameObjects.Graphics,
  streams: readonly Stream[],
  time: number,
) {
  g.clear()
  for (const { from, to, crop } of streams)
    for (let i = 0; i < GRAINS; i++) {
      const t = (i / GRAINS + time * 1.6) % 1,
        x = from.x + (to.x - from.x) * t + Math.sin(i * 7.3) * 2 * t,
        y = from.y + (to.y - from.y) * t,
        // From the spout high up down into the box
        high = 30 + 34 * t * (1 - t) - 14 * t
      g.fillStyle(TONES[crop][i % 3 ? 0 : 1]).fillRect(
        Math.round(x * PX),
        Math.round((y - high) * PX),
        4,
        4,
      )
    }
}

/** The bar above a vehicle that shows how full it is. */
export function drawFill(
  g: GameObjects.Graphics,
  { x, y }: { x: number; y: number },
  level: number,
  coarse: number,
  snap: (units: number) => number,
) {
  const box = (w: number, h: number, colour: number, long = w) =>
    g
      .fillStyle(colour)
      .fillRect(
        snap(x - (w / 2) * coarse),
        snap(y - 56 - (h / 2) * coarse),
        long * coarse * PX,
        h * coarse * PX,
      )
  box(24, 5, 0x3a1c14)
  box(22, 3, 0x7a5a48)
  if (level > 0)
    box(
      22,
      3,
      level >= 0.999 ? 0x7ed348 : 0xf0bc30,
      Math.max(1, Math.round(level * 22)),
    )
}

/** Grain for the hens, which becomes less. */
export function drawGrain(
  g: GameObjects.Graphics,
  grain: { x: number; y: number; left: number } | null,
) {
  g.clear()
  if (!grain) return
  for (let i = 0; i < grain.left * 2; i++) {
    const turn = i * 2.4,
      far = Math.sqrt(i) * 3.2
    g.fillStyle(i % 3 ? 0xefcb62 : 0xb88a30).fillRect(
      Math.round((grain.x + Math.cos(turn) * far) * PX),
      Math.round((grain.y + Math.sin(turn) * far * 0.5) * PX),
      3,
      3,
    )
  }
}
