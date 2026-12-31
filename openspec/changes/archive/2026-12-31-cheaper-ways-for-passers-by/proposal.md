# Cheaper ways for passers-by

Issue: #190

## Why

Since passers-by keep to the pavement, looking for their ways takes so much of a frame that the browser test of the speed sometimes fails. Marc also wants somewhat fewer of them.

## What Changes

- A search asks only the vehicles near it, and only one passer-by looks for a way in each frame.
- At most 10 instead of 14 passers-by are out near the player, and fewer in small streets too.

## Impact

- Specs: `passers-by`
- Code: `frontend/src/map/footway.ts`, `passers.ts`, `life.ts`, `frontend/src/vehicles/fleet.ts`
