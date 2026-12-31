# Proposal

Issue: #302

## Why

The owner wants Father Christmas to be out on 24 December only. So far he comes for as long as the village wears its lights, from 1 December to 6 January.

## What Changes

- Father Christmas sets out on 24 December only, from midnight to midnight by the clock of the village.
- The Christmas lights and the tree keep their time.

## Capabilities

### Modified Capabilities

- `father-christmas`: the day on which he comes.

## Impact

- **Code**: `calendar.ts` tells whether it is his day, and `MapScene.ts` asks for it.
