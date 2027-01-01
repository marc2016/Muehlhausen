# Proposal

Issue: #612
Version: patch

## Why

Whoever drives a car, a tractor, a lorry or a bus is only a few brown and pink pixels in the window. From behind nobody is seen in a car at all, and at night hardly anything is seen. Marc wants the figures in vehicles to be seen better, and chose this variant from pictures of the game.

## What Changes

- Behind the glass sits the real figure with face, hair, hat, beard and clothes, in the window that shows it best from each direction.
- A second person is shown the same way.
- At night a small light in the cabin shines on whoever sits there.
- In the open car the figure is the one of the carriages, and is seen through the windscreen.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: how people in vehicles look.

## Impact

- **Code**: `frontend/src/vehicles/` (`model.ts`, `windows.ts`, `rider.ts`, `cars.ts`, `companion.ts`, `fleet.ts`)
- **Server**: none
