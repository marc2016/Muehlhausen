# Let the snow ploughs drive slower

Issue: #199

## Why

The four vehicles took a fixed time for the round through all streets. When the map grew, the round became longer, and they raced at almost 60 km/h.

## What Changes

- The vehicles drive at most about 30 km/h.
- As many vehicles are on their way as it takes to clear each lane every eight minutes; at present eight.

## Capabilities

### Modified Capabilities

- `winter-service`: the speed of the vehicles.

## Impact

`frontend/src/map/rounds.ts` and `frontend/src/map/service.ts`.
