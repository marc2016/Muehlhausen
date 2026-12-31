# Let the snow ploughs drive slower

Issue: #199

## Why

The four vehicles took a fixed time for the round through all streets. When the map grew, the round became longer, and they raced at almost 60 km/h.

## What Changes

- The vehicles drive at most about 30 km/h.
- There are still four of them, as there should not be more traffic. Each lane has its turn every sixteen minutes instead of eight.
- Snow settles on the streets at half the speed, and the salt works longer.

## Capabilities

### Modified Capabilities

- `winter-service`: the speed of the vehicles.

## Impact

`frontend/src/map/rounds.ts`, `frontend/src/map/service.ts` and `frontend/src/map/streetsnow.ts`.
