# Proposal

Issue: #618
Version: patch

## Why

On ice skates the player turns into a round 3D model with a helmet and wide legs. The villagers who skate on the frozen lake are flat pixel figures as on foot, and that looks better. Marc saw both side by side and chose "Genau wie die anderen".

## What Changes

- On ice skates the player is the flat figure on foot, with the white boots and the short steps of the villagers on the lake, and without a helmet.
- Other players on ice skates look the same.
- Bicycles, skateboards, inline skates, sleds and go-karts stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: how somebody on ice skates looks.

## Impact

- **Code**: `frontend/src/vehicles/` (`iceskates.ts`, `skates.ts`, `kinds.ts`, `fleet.ts`), `frontend/src/map/` (`poses.ts`, `skaters.ts`)
- **Server**: none
