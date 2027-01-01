# Proposal

Issue: #599
Version: minor

## Why

Whoever rides along in a bus is asked where to get out with a list of names. The owner wants the map to open instead, so that one can see where one wants to go.

## What Changes

- "Mitfahren" in a bus opens the map at once, with the way of the line and the stops that lie ahead on it.
- A tap anywhere on the map chooses the stop of the line that is nearest to it. The list of places holds only the stops, in the order in which the bus gets there.
- "Ohne Ziel" still rides along without a stop.
- The open map shows where the player is while they are driven on.

### Assumptions (not yet confirmed by the owner)

- Only stops of the line on which the bus drives can be chosen, without changing buses.

## Capabilities

### Modified Capabilities

- `riding-along`: the stop of the bus is chosen on the map.

## Impact

- **Code**: `frontend/src/map/village.ts`, `frontend/src/vehicles/buses.ts`, `frontend/src/rides/choose.ts`, `frontend/src/MapScene.ts`. Map data and server stay as they are.
