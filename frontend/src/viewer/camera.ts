/** What is in view: the metres in the middle, and how many pixels of the page a metre takes. */
export interface Camera {
  x: number
  y: number
  zoom: number
}

interface Size {
  w: number
  h: number
}

/** The whole map in metres; it may begin left of its origin. */
export interface Bounds {
  left: number
  right: number
  bottom: number
}

/** So near that a metre is as large as in the game. */
const NEAREST = 32

const clamp = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value))

/** Keeps the middle on the map, and the map at least as large as the screen on one side. */
export function inside({ x, y, zoom }: Camera, size: Size, map: Bounds) {
  const whole = Math.min(size.w / (map.right - map.left), size.h / map.bottom)
  return {
    x: clamp(x, map.left, map.right),
    y: clamp(y, 0, map.bottom),
    zoom: clamp(zoom, whole, NEAREST),
  }
}

/** Zooms so that what is at this pixel, counted from the middle, stays there. */
export function zoomed(
  { x, y, zoom }: Camera,
  by: number,
  px: number,
  py: number,
  size: Size,
  map: Bounds,
): Camera {
  const next = inside({ x, y, zoom: zoom * by }, size, map).zoom,
    shift = 1 / zoom - 1 / next
  return inside({ x: x + px * shift, y: y + py * shift, zoom: next }, size, map)
}

/**
 * Of how many pixels of the art the pieces make one, for so many pixels of the screen a
 * metre. Nothing when it is so far away that the pictures made beforehand do.
 */
export function coarseFor(pixels: number): number | undefined {
  if (pixels < 2.7) return undefined
  // A metre has 16 pixels in the art.
  return [4, 2].find((coarse) => 16 / coarse >= pixels * 0.75) ?? 1
}
