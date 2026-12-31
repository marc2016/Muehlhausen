# Service buses with passengers

Issue: #202

## Why

A bus can already be driven (#71), but nobody ever rides in one. Buses that drive a line and take villagers along make the village livelier and give the player a new thing to do.

## What Changes

- The bus stops of OpenStreetMap stand on the map with their names. Until now most were left out.
- Four buses drive one line through the village, over the level crossing and along the Hellweg, in both directions.
- Passers-by wait at the stops, get on, ride a few stops and get off again.
- The player can stop a bus, ask for it and drive it, as with any car. At the stops passengers get on and off then, too.
- The stops are among the places on the map by name. The buses show there through the filter for vehicles.

## Capabilities

### New Capabilities

- `buses`: the line, the stops, the passengers, and driving a bus as the player

### Modified Capabilities

None.

## Impact

`tools/map/build_map.py` and the built map, `frontend/src/vehicles/` (`traffic.ts`, `roads.ts`, `parked.ts`, `fleet.ts`, new `line.ts`, `buses.ts`), `frontend/src/map/` (`passers.ts`, `life.ts`), `frontend/src/navigation/places.ts` and `MapScene.ts`. The server is not touched.
