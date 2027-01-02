# Proposal

Issue: #667
Version: patch

## Why

Vehicles are drawn flat since #626, but their tracks in the snow were still pressed where the tyres are when seen from above. So the tracks ran beside the vehicle instead of coming out from under its tyres.

## What Changes

- Tyre tracks begin at the tyres of the vehicle as it is drawn, in every direction, also below trailers, bicycles, sleds and carriages.
- Only the last axle leaves tracks. In a flat picture that points askew, tracks of the front axle would lie beside those of the rear.
- The place of the tyres is read from the model of each vehicle, so that it is right for all of them, also for new ones.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `snow-tracks`: where tyre tracks are.

## Impact

- **Code**: `frontend/src/map/prints.ts`, `frontend/src/vehicles/tyres.ts`, `frontend/src/vehicles/fleet.ts`, `frontend/src/MapScene.ts`
- **Server**: none
