# Proposal

Issue: #277

## Why

The owner wants a big lake for pedal boats and motorboats, on which one can skate in winter, and beside Mühlhausen a place kept free for the neighbouring village, shown as a building site. Of the two lakes proposed in pictures, the owner chose the larger one, south of the Werler Straße.

## What Changes

- The map grows by 768 metres to the east, to 2176 x 2560 metres. Nothing in the village moves, so saved places stay valid.
- New south of the Werler Straße: a lake about 600 metres across with an island, a beach, a path all around, a jetty, a slipway for boat trailers, a car park and a hut that hires out boats.
- In winter the lake is frozen. One can walk on it and skate on it with ice skates; cars stay off the ice.
- In the north-east a fenced building site keeps the place of Lünern free. Its houses are shells, with cranes, diggers and a board that says what is to come. People can look around in it.

### Assumptions (not yet confirmed by the owner)

- The neighbouring village is Lünern, right to the east of Mühlhausen; the speech recognition wrote "Lünen".
- The lake does not exist in reality. Its place, shape and everything at it are invented.
- The lake is frozen for the whole of the game's winter, whatever the weather.
- The boats themselves are #276.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the lake, its winter and the building site.
- `vehicles`: ice skates.

## Impact

- **Map tools**: `tools/map/` with sources for the larger area and `source/east.json`, drawn by hand.
- **Code**: new `frontend/src/map/lake.ts`, `site.ts` and `frontend/src/vehicles/iceskates.ts`; `frontend/src/map/skaters.ts`; `map.ts`, `minimap.ts`, `fleet.ts`, `fish.ts`, `gear/` and `MapScene.ts`. The server stays as it is.
