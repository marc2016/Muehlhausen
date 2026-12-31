# Proposal

Issue: #85

## Why

In winter snow lies on the village, but none ever falls. The owner wants it to snow now and then.

## What Changes

- In winter it snows now and then, with pauses in between, sometimes lightly and sometimes hard.
- Everyone in the game sees the same weather at the same time.
- While it snows by day, the light is a little duller.

### Assumptions (not yet confirmed by the owner)

- A shower lasts 6 to 12 minutes, and there are up to three an hour.
- The weather of the game is made up; it does not follow the real weather in Unna.
- Snow is only to be seen: nobody walks or drives slower, and it makes no sound.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: snow falls in winter.

## Impact

- **Code**: new `frontend/src/map/snow.ts`, drawn by `MapScene.ts`. The server stays as it is.
