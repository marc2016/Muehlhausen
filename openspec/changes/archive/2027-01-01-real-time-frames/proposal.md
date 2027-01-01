# Let every frame count for as long as it took

Issue: #581
Version: patch

## Why

For the first 120 frames after the start, and after every return to the window, Phaser counts a frame as at most 1/60 of a second. Without the focus it does so all the time, and a frame of more than 200 ms counts as one of those before it. A device with ten frames in a second played at a sixth of the speed for twelve seconds. It also let browser tests that hold a key for a fixed time fail on slow machines: the pallet jack did not get far enough for the pallet to be set down.

## What Changes

- The game uses the time that a frame really took. As before, one counts for a tenth of a second at most, so nobody jumps after a pause.
- The browser test of the forklifts pushes until the pallet can be lifted and set down, and now also checks that it was moved. That of the farm shop walks on until the counter is reached.
- A new browser test walks with few frames in a second and compares the way with the time.

## Capabilities

### Modified Capabilities

- `platform-runtime`: the speed of the game does not depend on the frame rate

## Impact

- `frontend/src/main.ts`
- `frontend/e2e/forklift.e2e.ts`, `farm-shop.e2e.ts`, new `pace.e2e.ts`
