# Proposal

Issue: #439

## Why

Farming needed a tractor or a barn so far. This is part C of the farming ideas that Marc chose: a patch for those who rather garden on foot, and a stall that buys what the farm gives.

## What Changes

- Every player has a patch beside the dairy farm with a row each of tomatoes, carrots, lettuce and pumpkins.
- A row is sown, watered on three days and harvested. Rain waters it, too.
- A stall at the Heerener Straße buys vegetables, eggs and milk.
- Carrots and lettuce are new food, also in the village shop, and carrots and potatoes make a soup on the stove.

### Assumptions (not yet confirmed by the owner)

- Seeds are free. Five plants stand in a row. Nothing dries up, it only waits for water.
- Rain counts only while the player is in the village, since there is a shower on almost every day.
- It grows all year round, as the fields do.
- One Taler for each piece, two for a pumpkin; never more than the shop asks for it.
- Vegetables are given to friends with the wheelbarrow, which can already tip them out for others.

## Capabilities

### New Capabilities

- `own-patch`: growing vegetables and selling what the farm gives.

## Impact

- **Code**: `farm/patch.ts`, `farm/patchArt.ts`, `farm/rows.ts`, `play/goods.ts`, `play/shop.ts`, `play/game.ts`, `play/merge.ts`, `camp/dishes.ts`, `map/flora.ts`, `MapScene.ts`.
- **Map**: a sign and a stall in `tools/map/source/farm.json`.
