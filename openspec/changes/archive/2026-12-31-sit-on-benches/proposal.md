# Proposal

Issue: #66

## Why

The owner wants to be able to sit down on the benches of the village. So far they only stand there.

## What Changes

- Beside a bench the player sits down with the key E or the button "Hinsetzen".
- The character is shown sitting, for the other players too. Two can sit on one bench.
- Walking on, E or the button "Aufstehen" gets the player up again.
- Nobody walks through the ends of a bench any more.

### Assumptions (not yet confirmed by the owner)

- Only the eleven benches from OpenStreetMap can be used; no invented ones are added.
- Sitting has no effect on the game; it is there for its own sake.

## Capabilities

### New Capabilities

- `benches`: sitting down on benches and getting up again.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/map/bench.ts`, a sitting picture of the character in `art.ts`, key and button in `MapScene.ts`. The server stays as it is.
