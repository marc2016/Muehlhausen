# Proposal

Issue: #9

## Why

After cars, the owner wants to drive tractors first, with trailers.

## What Changes

- Tractors stand at the farms and one near the start. They are slower than cars but almost as fast on fields as on streets.
- A tractor pulls a trailer that follows it in curves and can be backed up. Trailers can be hitched and unhitched with the key F or a button.
- There are two trailers: one full of grain and one with straw bales.

### Assumptions (not yet confirmed by the owner)

- One trailer at a time. The load is only for the look, because farm work is still open (#5).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: adds tractors and trailers.

## Impact

- **Code**: `frontend/src/vehicles/` gets a list of kinds, a tractor and trailers; `drive.ts` learns to pull; the HUD shows several buttons.
