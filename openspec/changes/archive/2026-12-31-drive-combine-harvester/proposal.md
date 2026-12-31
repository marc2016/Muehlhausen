# Proposal

Issue: #35

## Why

The owner chose the combine harvester as the next vehicle after tractors and bicycles (#10).

## What Changes

- Combine harvesters stand on three corn fields and on a meadow near the start. The player drives them like the other vehicles.
- The reel turns while the machine drives.

### Assumptions (not yet confirmed by the owner)

- It does not harvest yet: the corn stays as it is, because farm work is still open (#5).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: adds combine harvesters.

## Impact

- **Code**: a new model in `frontend/src/vehicles/combine.ts`; drawing any vehicle gets about three times as fast.
