# Proposal

Issue: #423

## Why

In winter snow lies on roofs, hedges and bins, but parked vehicles stay bare however long it snows. The owner wants cars to get snowed in.

## What Changes

- Snow gathers on vehicles that stand still: first a dusting, in the end a thick cap that also hides the windscreen.
- It falls off within the first metres of a drive.
- It melts when the village thaws, and there is none while no snow lies.

### Assumptions (not yet confirmed by the owner)

- All vehicles that can be parked get snowed in, not only cars: also trailers, tractors, bicycles and boats on land.
- Nobody has to sweep a car before driving, and snow on the windscreen does not hinder the driver.
- A bare vehicle is snowed in after about ten minutes of hard snow, and the snow melts within 20 minutes of thaw.
- Vehicles that have stood since before the last hour are fully snowed in while snow lies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: parked vehicles get snowed in.

## Impact

- **Code**: new `snowcaps.ts` in `frontend/src/vehicles/`; `model.ts`, `fleet.ts` and `MapScene.ts`. Map data and server stay as they are.
