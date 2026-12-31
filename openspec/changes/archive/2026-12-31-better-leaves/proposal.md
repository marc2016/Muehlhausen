# Draw better leaves on trees and bushes

Issue: #215

## Why

The leaves of trees, bushes and hedges repeated in a small grid that looked like bricks, the crowns were flat, and the trunks were striped posts. Marc wishes for better textures.

## What Changes

- Crowns, bushes and hedges consist of overlapping tufts of leaves with light from the top left and shade below.
- Trunks have furrowed bark, roots and the shade of the crown; beeches stay smooth and birches white.
- Spruces have hanging boughs, pines have clouds of needles, and snow lies on top of both in one piece.
- Bare birches, willows and maples have fine twigs in winter like the other trees.

Where plants stand, their colours and the snow on bushes (#194) stay as they are.

## Capabilities

### Modified Capabilities

- `village-map`: what trees and hedges look like
- `vegetation`: what shrubs look like

## Impact

Only pictures change: `frontend/src/map/art.ts`, `foliage.ts` and `hedges.ts`.
