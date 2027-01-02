# Proposal

Issue: #684
Version: minor

## Why

Marc asked to go through everything inside the ring of Unna step by step, to compare it with the aerial images and to make it look more like an inner city, also where that departs from the map data. Beside the aerial images the game shows car parks as shapeless asphalt with scattered cars, cars on lawns, large car parks of reality as lawns or as paved squares full of trees, yards of the old town as lawns with gnomes, trampolines and sheds, lanes of asphalt, and single odd places.

## What Changes

- Car parks of the town get bays with white lines, and the cars stand in them in rows.
- Car parks that the data lack are drawn by hand after the aerial images: at the hospital, at the Kantstraße and at the Schulstraße. No car stands on a lawn any more.
- The yards of the old town are paved. Only those that are gardens in reality stay green. Garden furniture leaves the yards; trees, planters and bicycle stands stay or come.
- The lanes of the old town are cobbled instead of tarred.
- Single odd places are tidied: the lawns at the Neumarkt, the loop of road and the half pitch at the Südwall, a hedge in a zigzag, stubs of asphalt that end in a lawn.
- The supermarket at the Ostring (#682) is left out.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: car parks of the town, yards and lanes of the old town.

## Impact

- **Map**: `tools/map/centre.py` and `tools/map/source/town/centre.json` (new), a few lines of `build_map.py`; `frontend/public/map/` is built anew. No house changes its number.
- **Code**: `frontend/src/map/map.ts` for the cobbles.
- **Server**: none
