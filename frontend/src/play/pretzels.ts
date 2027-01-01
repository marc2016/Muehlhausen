import { foodIcon } from '../camp/food'
import { PRETZELS } from './hunger'

/** Draws the row of pretzels that shows how full the player is, when it changes. */
export function pretzelRow(row: HTMLCanvasElement) {
  const full = foodIcon('pretzel'),
    { width, height } = full,
    eaten = document.createElement('canvas'),
    g = eaten.getContext('2d')!
  eaten.width = width
  eaten.height = height
  // Only its shape, dark enough to be seen on grass and on snow.
  g.drawImage(full, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = '#2a1712'
  g.fillRect(0, 0, width, height)
  row.width = PRETZELS * width
  row.height = height
  let shown = -1
  return (left: number) => {
    if (left === shown) return
    shown = left
    const c = row.getContext('2d')!
    c.clearRect(0, 0, row.width, height)
    for (let i = 0; i < PRETZELS; i++) {
      const part = Math.min(1, Math.max(0, left - i)) * width
      c.globalAlpha = 0.8
      c.drawImage(eaten, i * width, 0)
      c.globalAlpha = 1
      if (part)
        c.drawImage(full, 0, 0, part, height, i * width, 0, part, height)
    }
    row.setAttribute(
      'aria-label',
      `Hunger: noch ${`${left}`.replace('.', ',')} von ${PRETZELS} Brezeln`,
    )
  }
}
