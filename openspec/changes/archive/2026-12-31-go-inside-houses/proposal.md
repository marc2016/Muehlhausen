# Proposal

Issue: #13

## Why

Houses in the village are scenery so far: the player stops at the wall. The owner wants the player to be able to go into them.

## What Changes

- The player enters a house by walking into its front door and leaves it by walking out of the door again.
- Each house has furnished rooms, which are made up and stay the same on every visit.
- The help text names the new possibility.

### Assumptions (not yet confirmed by the owner)

- Every house with a visible front door is open, about 520 of them. Garages, barns and halls stay closed, and so do the fire station and the Philipp-Nicolai-Haus, because a made-up home would be wrong there.
- Inside there is only something to look at. What the player can do there belongs to the game mechanics (#5).
- A house has one storey inside, without stairs.

## Capabilities

### New Capabilities

- `house-interiors`: which houses can be entered, how, and what is inside.

### Modified Capabilities

None. A wall still stops the player, as `village-map` says.

## Impact

- **Code**: a new scene and the drawing of rooms in `frontend/`; small additions to the map scene. No change to the map data or the server.
