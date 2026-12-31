# Proposal

Issue: #6

## Why

The owner wants to get into cars and drive around, "a bit like in GTA". The map has streets that are wide enough, but its cars are only scenery.

## What Changes

- Every parked car on the map can be driven. More cars stand in front of garages, and one beside the place where the game starts.
- The player gets in and out with the key E or a button on the screen.
- Cars steer in curves, are slower off the streets, go backwards and stop at obstacles.
- Cars are drawn in 32 directions instead of four, in the look of the drafts.

### Assumptions (not yet confirmed by the owner)

- Every car is open to everyone; there are no keys, no fuel, no damage and no traffic rules.
- A car stays where the player leaves it until the game is loaded again.

## Capabilities

### New Capabilities

- `vehicles`: which vehicles there are, how a player uses them and how they move.

### Modified Capabilities

None.

## Impact

- **Code**: adds `frontend/src/vehicles/`; small changes to `MapScene.ts`, `map/hud.ts` and `map/player.ts`.
- **Later changes**: tractors (#9), bicycle and skateboard (#15) and other vehicles (#10) use the same driving and drawing. Other players' cars belong to #4.
