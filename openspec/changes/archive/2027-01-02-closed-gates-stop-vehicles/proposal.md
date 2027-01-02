# Proposal

Issue: #691
Version: patch

## Why

The gates of the level crossings close before a train comes, but players drive straight through them. Marc wants a closed gate to stop vehicles.

## What Changes

- A closed gate stops every vehicle that a player drives, also backwards and with a trailer.
- Nothing is pushed through a closed gate either.
- Whoever is between the gates when they close, or has an arm come down on them, can still leave.

## Capabilities

### Modified Capabilities

- `trains`: the gates of the level crossings stop vehicles.

## Impact

- **Code**: `frontend/src/map/gates.ts`, `frontend/src/vehicles/` (`drive.ts`, `sled.ts`, `fleet.ts`), `MapScene.ts`
- **Server**: none
