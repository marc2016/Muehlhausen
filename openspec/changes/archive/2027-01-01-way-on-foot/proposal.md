# Proposal

Issue: #596
Version: minor

## Why

The owner wants the navigation display while walking, too. To a chosen place there are arrows on foot, but their pale blue is hardly visible on grey pavements. With an errand, which is mostly done on foot, the game shows only the direction as the crow flies.

## What Changes

- Whoever carries something for an errand is led to its destination: arrows on the ground, the way on the maps, and its real length and direction on the signpost.
- A place that the player chooses goes first; afterwards the way of the errand is back.
- On foot the arrows have a dark edge, so that they stand out from pavements and paths.

### Assumptions (not yet confirmed by the owner)

- Without an accepted errand there is no way to the nearest door that needs help, only the direction as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `navigation`: errands have a way, and arrows are easy to see on foot.

## Impact

- **Frontend**: `MapScene.ts`, `play/play.ts` and `navigation/errand.ts`.
