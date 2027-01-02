# Proposal

Issue: #646
Version: minor

## Why

Marc tried out all vehicles in a demo (#626), side by side on a large car park, and wants that place in the real game: for admins directly, for everybody else behind a secret place, and always with every vehicle there is.

## What Changes

- A test ground with every kind of vehicle of the game, each on a place of its own and ready to be driven: trailers to be hitched, a lake for the boats, a rink for the ice skates and a snowy slope for the sled.
- It is filled from the list of kinds, so a vehicle that is added to the game later stands there by itself. On every visit all are back in their places.
- A list of all vehicles brings the player to any of them.
- Admins get there from the menu "Admin".
- Everybody else finds a hidden hatch at the edge of the woods in the north-west of the village.

## Capabilities

### New Capabilities

- `vehicle-test-ground`: the test ground, what stands on it and how one gets there.

### Modified Capabilities

None.

## Impact

- **Code**: `frontend/src/TrackScene.ts` and `frontend/src/track/` (new), `frontend/src/MapScene.ts`, `frontend/src/vehicles/fleet.ts`, `frontend/src/pad/`
- **Server**: none; each player is alone on the test ground
