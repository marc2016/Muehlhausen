# Wide maps on large screens

Issue: #221

## Why

The village is nearly twice as high as wide, so on a large screen its map is a narrow column with much unused space beside it. The owner wants the map wider there, to see more.

## What Changes

- On large screens the village map uses the width of the screen and shows a part of the village, larger than before. It opens where the player is and is moved with the wheel, the mouse or a finger.
- A button switches to the whole village and back.
- The mini map is larger on large screens and shows more of the surroundings.
- Phones keep both maps as they are.

## Capabilities

### New Capabilities

### Modified Capabilities

- `mini-map`: both maps are wider on large screens

## Impact

- `frontend/src/map/village.ts` and `frontend/src/style.css`.
