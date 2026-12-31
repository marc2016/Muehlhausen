# Proposal

Issue: #236

## Why

The gullies at the kerb are only painted on. Marc wants them to get blocked now and then, so that a puddle forms and the player has to free them with the right vehicle, a street sweeper. It shall also drive around the village on its own.

## What Changes

- Now and then a gully gets blocked, mostly one at the kerb. Leaves lie on it, and a puddle grows on the street.
- Two sweepers drive through all streets all year and free what they pass. Players can borrow them as they borrow a snow plough. Another one stands near the start.
- A player who drives slowly over a blocked gully with a sweeper frees it and gets 5 Taler.
- Round covers lie in the streets where a sewer usually has them, no longer at random.

## Capabilities

### New Capabilities

- `street-sweeping`: blocked gullies, sweepers and how players free gullies.

### Modified Capabilities

None.

## Impact

- **Code**: `map/gullies.ts`, `vehicles/sweeper.ts`, `map/service.ts`, `map/map.ts`, `play/play.ts`, `play/merge.ts`, `MapScene.ts`.
- **Map**: `manholes` in `world.json`, built by `build_map.py`.
- **Saved games**: a new optional part `gullies`.
- **Online**: no new messages.
