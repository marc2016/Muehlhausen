# Proposal

Issue: #560
Version: minor

## Why

The A 44 crosses the south of the map, but nobody drives on it. The owner asked for many cars on it and for the two rest areas that lie there, one on each side and without a petrol station.

## What Changes

- Many cars, lorries, semi-trailers and buses drive on both carriageways, also on the viaducts.
- The two rest areas are on the map as the aerial images show them: lanes, slanting bays for lorries, small ones for cars, toilets and, in the south, a noise wall.
- Some vehicles leave the motorway, park at a rest area for a while and drive on. They stop for the player.
- Lorries stand there, and seven cars that players can take.

### Assumptions (not yet confirmed by the owner)

- The motorway itself stays closed to players. The rest areas are open to them by the paths through the wood.
- Signs, tables, boards and which vehicles park there are invented; the toilets cannot be entered.
- At night there is less traffic.
- Who drives on the motorway cannot be stopped or asked for the vehicle.

## Capabilities

### New Capabilities

- `motorway`: the traffic on the A 44 and its rest areas.

### Modified Capabilities

- `village-map`: a deck stays see-through with the traffic on it.

## Impact

- **Map**: `tools/map/restareas.py` and `source/restareas.json`; `world.json` gets `highway`.
- **Frontend**: `vehicles/highway.ts` (traffic), `map/restareas.ts` (drawings). Nothing changes in the backend.
