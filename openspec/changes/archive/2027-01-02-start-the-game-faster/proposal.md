# Proposal

Issue: #642
Version: patch

## Why

Since the town of Unna belongs to the map, the start of the game takes as long as the speed check allows: 6 seconds from the tap to the village. On slow machines of GitHub it takes a little more, and pull requests that have nothing to do with it fail. The start has to become faster; the limit stays.

## What Changes

- The helpers beside the game start when the page opens. One that is made just before the map opens begins only when the map is built, because the page is busy, and the village stayed dark until a time ran out.
- The ground around the player and the vehicles parked there are the first things the helpers do.
- The pictures of the map are unpacked in about half the time.
- The map, the animals, the hedges, the parked cars, the gardens and the crafts do less work for the same result when they are made.
- The view from above, which the mini map uses, is drawn by a helper after the village has appeared.

## Capabilities

### Modified Capabilities

- `map-view`: what is made ready while the title is shown, and what waits until the village is seen.

## Impact

- **Code**: `frontend/src/main.ts`, `frontend/src/MapScene.ts`, `frontend/src/map/`, `frontend/src/vehicles/`, `frontend/src/crafts/sites.ts`
- **Server**: none
- **Map files**: none
