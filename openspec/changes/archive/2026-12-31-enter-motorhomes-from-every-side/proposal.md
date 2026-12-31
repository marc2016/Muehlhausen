# Let players into the motorhomes from every side

Issue: #361

## Why

Marc could not get into the motorhomes and tried it at the back. The one at the start was missing all through Advent, because the Christmas tree stands in its place. The others opened only right at the door on their right-hand side, while whoever gets out of the driver's seat stands on the left.

## What Changes

- The motorhome at the start stands on a lawn that is free all year. Every vehicle has its place in Advent, too, and a test checks it.
- The button to go in appears on every side of a motorhome, not only at its door.
- That button shows a tent, so that it differs from the one for getting in at the wheel.
- The back has a door as well: whoever walks against it gets in.

## Impact

- Specs: `motorhomes`
- Code: `frontend/src/vehicles/parked.ts`, `fleet.ts`, `motorhomes.ts`, `frontend/src/MapScene.ts`
