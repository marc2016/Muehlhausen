# Proposal

Issue: #309

## Why

With more vehicles in the village, the game stuttered for up to 131 ms on the owner's computer. The shape of a model is computed when it is first seen, all at once: 40 to 190 ms for most of the larger ones in a test browser. The mini map took 2.5 ms of each frame.

## What Changes

- The shape of a vehicle is computed in small steps, beginning before it comes into view.
- New pictures of vehicles share a few milliseconds per frame. Until its new picture is there, a vehicle keeps the one before.
- After the start and after a jump to another place the map stays dark until the vehicles are there, too, still for two seconds at the most.
- The maps are brought up to date ten times a second, and the size of the mini map is no longer asked for each time.

### Assumptions (not yet confirmed by the owner)

- A vehicle may show its old direction or its empty seat for a moment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: new vehicles do not stop the game.

## Impact

- **Code**: `model.ts`, `album.ts` and `fleet.ts` in `frontend/src/vehicles/`; `minimap.ts`, `post.ts`, `service.ts` and `trains.ts` in `frontend/src/map/`; `MapScene.ts`. The server stays as it is.
