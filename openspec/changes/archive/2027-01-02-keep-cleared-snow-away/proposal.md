# Proposal

Issue: #698
Version: patch

## Why

Snow that a player has just cleared is sometimes white again at once. On foot, each player can have only 120 cleared places, so after about half a minute of pushing the shovel each new piece makes an older one white again. With a plough, one line across the street in every 16 metres west of the old map edge (Uelzen and Unna) cannot be cleared. Online, the server drops a piece that arrives too soon after the one before, which leaves snow in the lane.

## What Changes

- A player can have 600 cleared and 400 gritted places at a time instead of 120 and 80, and the village 3000 changes instead of 2000.
- The plough clears all of the street in the whole map.
- The server accepts a few changes that arrive together, at the same pace on average as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-marks`: what is cleared stays clear while a player goes on, and changes that arrive together count.
- `winter-service`: a player's plough leaves no lines of snow, wherever it drives.

## Impact

- **Code**: `frontend/src/map/clearing.ts`, `frontend/src/marks/marks.ts`
- **Server**: `Marks.java`, `Village.java`; no migration
