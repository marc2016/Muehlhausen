# Proposal

Issue: #652
Version: minor

## Why

The bicycle in the racks is only drawn, and Marc asked what it is meant to be. He wants a real one there, one to get on.

## What Changes

- The racks are drawn empty, and a bicycle to ride stands at each of them, in all villages and in Unna.
- It stands across in front of the hoops, where it is seen from the side; from the front it is hardly recognised.
- The bicycles that stood beside the racks of the three stations are now the ones at these racks.

### Assumptions (not yet confirmed by the owner)

- One bicycle for each rack, in one of three colours.

## Capabilities

### Modified Capabilities

- `vehicles`: a bicycle stands ready at every rack.

## Impact

- **Code**: `vehicles/parked.ts`, `map/houses.ts`. The map data does not change.
