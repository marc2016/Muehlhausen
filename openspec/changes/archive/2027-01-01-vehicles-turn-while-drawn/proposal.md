# Let vehicles turn and appear while their pictures are drawn

Issue: #538
Version: patch

## Why

Since pictures of vehicles are drawn over several frames, a vehicle that turns asked for the picture of a new direction before the one before was done, and gave that one up. The helicopter and the carriages kept their old direction for as long as they turned. The driven vehicle took all the time of each frame for pictures that were never finished, so others that came into view stayed invisible for seconds. On a slow device it was worse, as the time for pictures is a part of each frame and it shows fewer frames.

## What Changes

- A picture that was begun for a vehicle is finished and shown before the next one is begun. A carriage does the same for all its pictures together.
- Vehicles of which nothing is to be seen yet come first. The driven vehicle takes at most a part of the time, and its body comes before its shadow.
- The pictures of the directions next to that of the driven vehicle are drawn ahead, and so are those of vehicles that are about to come into view.
- The time for pictures in a frame grows with the time that the frame before took, up to a limit.
- The shapes of all kinds of vehicles are worked out beside the game, those close to the player first.

## Capabilities

### Modified Capabilities

- `vehicles`: how the pictures of vehicles are scheduled

## Impact

- `frontend/src/vehicles/fleet.ts`, `model.ts`, new `ahead.ts`, `bake.worker.ts`, `shapes.ts`
- `frontend/src/MapScene.ts` starts and stops the helper
