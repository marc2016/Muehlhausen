# Proposal

Issue: #517
Version: minor

## Why

The posters on the street lamps only changed with the season. The owner wants them to change more often, and wants to look at a poster large when standing at it.

## What Changes

- Every ten minutes another poster hangs on each of the lamps that carry one. It never changes in view of the player.
- Whoever stands at such a lamp gets the action "Ansehen", which shows the poster large, with its own picture and text.
- Seven new posters: pizza, taxi, bus, bowling, carriages, camping and kites.

### Assumptions (not yet confirmed by the owner)

- Ten minutes, in real time.
- The texts on the large posters.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: posters change, and can be read from close by.

## Impact

- **Code**: `posters.ts`, `map.ts`, `MapScene.ts` and `style.css`; new `posterscenes.ts` and `posterview.ts` in `frontend/src/map/`. Map data and server stay as they are.
