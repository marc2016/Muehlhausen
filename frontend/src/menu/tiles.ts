/** One thing the menu leads to. */
export interface Tile {
  /** Where it stands among the others; the smallest comes first. */
  order: number
  label: () => string
  /** The path of its icon, on a grid of 12 by 12. */
  icon: () => string
  run: () => void
  /** The menu stays open, because the label says what changed. */
  stays?: true
}

const tiles = new Set<Tile>()

/** Puts something into the menu of small screens. Returns a function that takes it away. */
export function addTile(tile: Tile): () => void {
  tiles.add(tile)
  return () => void tiles.delete(tile)
}

export const allTiles = () => [...tiles].sort((a, b) => a.order - b.order)
