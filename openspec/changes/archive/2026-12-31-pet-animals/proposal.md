# Proposal

Issue: #67

## Why

The owner wants to pet the animals of the village. So far they only react when the player comes near.

## What Changes

- A button "Streicheln" appears beside a dog, a cat or a cow, on a keyboard the key E does the same.
- The animal stands still and enjoys it, with a heart and its voice.
- Cats come to a player who stands still for a moment, because they run away from one who walks up to them.

### Assumptions (not yet confirmed by the owner)

- Tree frogs still jump into the water and cannot be petted.
- Petting has no effect on the game: no points, no friendship.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `animals`: adds petting and that cats come closer to someone who stands still.

## Impact

- **Code**: `frontend/src/map/` (animals, `Life`), the buttons in `MapScene` and the voices in `sound/ears.ts`.
