# Carriages get out of tight bends

Issue: #514
Version: patch

## Why

On a round trip a carriage sometimes stopped in a tight bend and never went on, and the cars behind it queued. It stood with less than one step of room in front of something beside the street, and only who had no room at all tried to get away. This also made a test fail now and then, as parts of the village there used real chance.

## What Changes

- Whoever stands askew with less than one step of room gets away like those without any, unless another vehicle stands in front.
- The test of the rides always runs with the same numbers, and includes two rides that got stuck.

## Capabilities

### Modified Capabilities

- `traffic`: long vehicles get out of tight bends

## Impact

- `frontend/src/vehicles/traffic.ts` and `frontend/src/rides/rides.test.ts`
