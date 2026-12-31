# Proposal

Issue: #26

## Why

Players can drive cars (#6), and passers-by and animals (#12, #14) are on and beside the streets. Without a reaction a car drives straight through them.

## What Changes

- Passers-by and animals leap out of the way of a car, and passers-by complain.
- Who stands close beside the lane waits until the car has passed.
- A car stops in front of someone who cannot get away. Nobody is hurt.

### Assumptions (not yet confirmed by the owner)

- Nobody can be run over. The owner wants driving "a bit like in GTA", but the game shows a real village.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `passers-by`: adds how passers-by react to cars.
- `animals`: adds how animals react to cars.

## Impact

- **Code**: `frontend/src/map/` (creatures, passers-by, `Life`); the driving code does not change.
