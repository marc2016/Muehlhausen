# Proposal

Issue: #438

## Why

Cows could only be petted, and hens only watched. This is part B of the farming ideas that Marc chose, after the fields (#437).

## What Changes

- Cows at the rails of the barn are fed and then milked, each once a day.
- A hen house stands at the dairy farm, with fresh eggs every day and more of them for whoever strews grain.
- Milk and eggs go into the bag, for the recipes that need them.

### Assumptions (not yet confirmed by the owner)

- Every player has their own cows and eggs each day, so that nobody comes too late.
- Feed and grain cost nothing. Milk and eggs can be sold with part C (#439).
- Three eggs a day, and three more after feeding.

## Capabilities

### New Capabilities

- `farm-animals`: feeding, milking and collecting eggs.

## Impact

- **Code**: `farm/yard.ts`, `HouseScene.ts`, `map/stableArt.ts`, `map/farm.ts`, `map/wildlife.ts`, `play/game.ts`, `play/merge.ts`.
- **Map**: one more thing in `tools/map/source/farm.json`.
