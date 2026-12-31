# Proposal

Issue: #343

## Why

The owner saw toy ducks and paper boats reach over the bank, and asks for the same care for ducks and other animals. They should also swim below bridges visibly instead of vanishing and coming back.

## What Changes

- Toys on the water are about two thirds as large, sit in the water with a reflection and small waves, and keep between the banks.
- Toys and wild ducks glide below bridges piece by piece, in the shadow of the bridge.
- Ducks keep their whole body on the water, and animals on land keep out of it.

### Assumptions (not yet confirmed by the owner)

- Ducks do not rest below bridges and only swim below narrow ones.

## Capabilities

### Modified Capabilities

- `stream-toys`: staying between the banks, passing below bridges.
- `wildlife`: ducks below bridges.
- `animals`: animals on land keep out of the water.

## Impact

- **Frontend**: `toys/`, new `map/beneath.ts`, `map/map.ts`, `map/wildlife.ts`, `map/animals.ts`, `map/life.ts`.
