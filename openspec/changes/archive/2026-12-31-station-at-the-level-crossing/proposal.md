# Proposal

Issue: #324, #93

## Why

The trains only pass through. The owner wants a small station beside Mühlhausen and chose, from pictures, an old brick station at the level crossing of the Mühlhausener Hellweg.

## What Changes

- Two platforms beside the tracks west of the level crossing, a brick station with a clock and a canopy, and a forecourt with parking, bicycle stands and a bench.
- The regional train stops there in both directions. Freight trains still pass through.
- Gates at the level crossing close before a train comes.
- The buses go past the station and have a stop there.
- The station is a place on the maps, so one can navigate to it.

### Assumptions (not yet confirmed by the owner)

- The station is invented. The noise barrier behind the southern platform stands four metres further from the tracks than in reality.
- The building cannot be entered, and nobody gets on the train yet.
- The buses take the way over the level crossing once per round instead of passing below the railway bridge twice.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the station.
- `trains`: the stop and the gates.
- `buses`: the stop at the station.

## Impact

- **Map tools**: `tools/map/build_map.py` with `source/station.json`, drawn by hand.
- **Code**: new `frontend/src/map/station.ts` and `gates.ts`; `trains.ts`, `map.ts`, `line.ts`, `places.ts` and `MapScene.ts`. The server stays as it is.
