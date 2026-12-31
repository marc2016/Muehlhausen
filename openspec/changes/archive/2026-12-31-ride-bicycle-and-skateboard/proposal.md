# Proposal

Issue: #15

## Why

The owner asked for a bicycle and a skateboard. Both are quick ways through the village that also fit where cars do not.

## What Changes

- Bicycles stand in front of some houses and beside the start, skateboards lie near the sports grounds and beside the start.
- The player gets on and off as with a car and is visible while riding. The bicycle shows the pedals turning.
- The skateboard can jump with the space bar or a button.

### Assumptions (not yet confirmed by the owner)

- One trick, the jump, is enough for now, and it does not get the player over obstacles.
- The skateboard rolls badly on grass and is slower there than walking.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: adds bicycles and skateboards.

## Impact

- **Code**: new models in `frontend/src/vehicles/`; vehicles can have several pictures in turn and can be so light that they turn on the spot.
