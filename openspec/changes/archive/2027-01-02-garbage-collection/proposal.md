# Proposal

Issue: #629
Version: minor

## Why

Marc wants a garbage collection that drives round regularly. The residents put out their bins before, so every house needs a bin somewhere, and these are emptied. One bin for each house is enough for now.

## What Changes

- Every house of the villages gets a bin: one that already stands there, or a new one at its wall.
- Orange garbage trucks drive through all streets of the villages from 6 to 20 o'clock. A loader rides on the step behind, fetches each bin, has it emptied by the lift and puts it back.
- Residents take their bin to the street some minutes before the truck comes and fetch it afterwards.
- Players can drive the truck like other vehicles, see it on the map, and hear it.

Assumed, as Marc did not say it: every day, four trucks, each bin about once an hour, and the town of Unna not yet (its services are #585). Marc chose the orange truck from a picture.

## Capabilities

### New Capabilities

- `garbage-collection`: the trucks, the bins at the street and the residents who bring them.

### Modified Capabilities

- `village-map`: bins may stand at the kerb while the truck is due.

## Impact

- **Code**: `frontend/src/map/` (`bins.ts`, `garbage.ts`, `deliveries.ts`, `post.ts`, `decor.ts`, `map.ts`), `frontend/src/vehicles/garbage.ts`, `frontend/src/MapScene.ts`, lists of vehicle kinds in navigation, sound and friends
- **Server**: none
