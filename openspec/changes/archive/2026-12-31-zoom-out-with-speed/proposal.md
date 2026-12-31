# Proposal

Issue: #133

## Why

In a fast vehicle the player sees too little of the way ahead, most of all on phones. The owner wants the view to zoom out a little while the vehicle gets faster and to come back in slowly when it slows down.

## What Changes

- The faster the vehicle goes, the more the view shows: about 1.7 times as much each way in a car at top speed, at most twice as much in a helicopter.
- The view glides out and, more slowly, back in, also after getting out.
- The step the player chose stays the base. The view never goes further out than the furthest step.
- While the view glides or is wider than the chosen step, the edges of the pixels are smoothed, because pixels cannot be whole at every size.

### Assumptions (not yet confirmed by the owner)

- It applies to everything that can be driven, also bicycle and skateboard, but not to sprinting on foot.
- How far and how fast the view glides.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map-view`: the view widens with the speed; pixels are whole except while it does.

## Impact

- **Code**: new `frontend/src/map/glide.ts`; `MapScene.ts`, `textures.ts`, `undergrowth.ts` and `darkness.ts`. The server stays as it is.
