# Proposal

Issue: #210

## Why

The owner wants to pick flowers for a bouquet.

## What Changes

- On foot, the player can pick any flower that blooms within reach, with a button or the key E. It disappears, and the bag counts it.
- With five or more flowers the bag offers to bind a bouquet. It shows the flowers that were picked, and the figure holds it in hand, also for others.
- Christmas roses and snowdrops bloom in winter, so that there is something to pick all year.

### Assumptions (not yet confirmed by the owner)

- A picked flower is missing only for the player who picked it and blooms again after one real day.
- A bouquet has 5 to 12 flowers, there is one at a time, and it does not wilt.
- Roses and other shrubs cannot be picked, and neither can flowers that players planted.

## Capabilities

### New Capabilities

- `flowers`: picking flowers and binding a bouquet.

### Modified Capabilities

- `vegetation`: two flowers bloom in winter.

## Impact

- **Frontend**: new folder `frontend/src/flowers/`, additions to `gear/`, the bag, the saved game, `map/plants.ts`, `map/flora.ts`, `map/undergrowth.ts` and `MapScene.ts`.
- **Backend**: `Village.java` passes on which flowers a bouquet has.
