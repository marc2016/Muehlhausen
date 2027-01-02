# Design

## Decisions

- **The map stays as it is.** The stalls remain in `world.json`. `GameMap.setMarket` says which of them stand now, as `setStages` does for felled trees, and the painter draws only the pieces around them again.
- **No stalls until the clock is asked.** A map begins without them, so the place where a saved game goes on is respected as well.
- **A stall waits for its place.** It comes as soon as no player, villager, vehicle or tent is in its place, so that nobody is stuck in it. Each waits for itself. Once it stands, it stays until the market is over.
- **The clock of the game counts**, so a time set by an admin works for the market too.
