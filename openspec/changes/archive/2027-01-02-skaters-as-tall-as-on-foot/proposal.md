# Proposal

Issue: #696
Version: patch

## Why

On inline skates the player is about a third taller than on foot. Head and body have been those of the figure on foot since #626, but the legs below them are still twice as long as on foot. The skateboard has the same legs.

## What Changes

- On inline skates and on the skateboard the legs are as long as on foot, so that only wheels and helmet add to the height.
- The inline skates are a little lower, so that they fit these legs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `avatars`: how tall somebody is on inline skates and on a skateboard.

## Impact

- **Code**: `frontend/src/vehicles/rider.ts`, `frontend/src/vehicles/skates.ts`, `frontend/src/vehicles/skateboard.ts`
- **Server**: none
