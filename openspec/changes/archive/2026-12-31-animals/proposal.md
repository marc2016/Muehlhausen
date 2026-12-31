# Proposal

Issue: #12

## Why

The village is empty: apart from the player nothing moves. The owner wants cows on the pastures, dogs and cats in the village, and the tree frogs that really live in Mühlhausen.

## What Changes

- Herds of cows graze on the fenced pastures.
- Dogs and cats live at some of the houses.
- Tree frogs sit at the banks of streams and ponds.
- Every kind reacts when the player comes near.

### Assumptions (not yet confirmed by the owner)

- Animals only bring the village to life. Feeding, petting or keeping them belongs to the game mechanics (#5).
- Which house has a dog or a cat is invented, not taken from real residents.
- Every player sees their own animals until there is a common world (#4).

## Capabilities

### New Capabilities

- `animals`: which animals live where and how they behave towards the player.

### Modified Capabilities

None.

## Impact

- **Code**: new files in `frontend/src/map/` and a few lines in `frontend/src/MapScene.ts`. The files of the map do not change.
