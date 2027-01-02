# Design

## Decisions

- **Only the picture changes.** `roofPlan` splits the depth that the picture of a house already has. Place, size and number of every building stay, so paths, doors, saved games and the map data are not touched.
- **Limits in metres.** One slope is at most about 10 m deep as drawn, two slopes 16 m. Beyond that a house at least 15 m wide has a flat middle, and a narrower one a lower part behind it.
- **One plan for everyone.** `roofOf` gives the front slope, so Father Christmas lands on it, and roofers and chimney sweeps work there. The chimney stands at its ridge.
- **Invented, not seen.** What stands on the flat roofs is chosen by the number of the house. The colour of the tiles still follows the aerial images.
