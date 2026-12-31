/** The size of the game's box on the page, in pixels of the page. */
export interface Box {
  clientWidth: number
  clientHeight: number
}

/**
 * The size of the game: one pixel for every pixel of the screen, so that none
 * is blurred. It comes from a box that the canvas cannot stretch. `innerWidth`
 * would not do, because it grows while the canvas is wider than a phone that
 * was just turned upright, and the game would stay at that size.
 */
export const gameSize = (box: Box, ratio: number) => ({
  width: Math.max(1, Math.round(box.clientWidth * ratio)),
  height: Math.max(1, Math.round(box.clientHeight * ratio)),
  zoom: 1 / ratio,
})

/** What the notch and the home indicator take at the top and at the bottom, in pixels of the page. */
export function safeArea() {
  const style = getComputedStyle(document.documentElement),
    read = (side: string) =>
      parseFloat(style.getPropertyValue(`--safe-${side}`)) || 0
  return { top: read('top'), bottom: read('bottom') }
}
