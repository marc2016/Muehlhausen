# Proposal

Issue: #220

## Why

Passers-by open umbrellas in the rain. The owner wants to use one too.

## What Changes

- The bag offers an umbrella. It is opened and closed with the same button as the other devices.
- The figure holds it like the passers-by do, and all other players see it.

### Assumptions (not yet confirmed by the owner)

- The umbrella is there from the start, and every player has the same red and white one.
- It can be opened in any weather, does not change how fast one walks, and no storm breaks it.
- It closes when the player gets into a vehicle, goes into a house or sits down.

## Capabilities

### Modified Capabilities

- `devices`: an umbrella.

## Impact

- **Frontend**: additions to `frontend/src/gear/` and `MapScene.ts`. The drawing is the one in `map/umbrella.ts`.
- **Backend**: none, because messages name devices by number.
