# Drive forklifts in the industrial estate

Issue: #447

## Why

The forklifts in the industrial estate only stood there. Players asked to drive them, and the
pallets and containers in the yards are there to be moved.

## What Changes

- Three machines can be used: an open forklift, a heavy one with a cabin for containers, and a
  pallet jack that is pushed on foot.
- The pallets, crates, mesh boxes and single containers in the yards can be lifted, carried, set
  down elsewhere and stacked up to three high. All players see the same.
- After a day everything is back at its first place.

## Impact

- Specifications: `forklifts` (new), `village-marks`
- Code: `frontend/src/vehicles/forklift.ts`, `wares.ts` and `cargo.ts`, `fleet.ts`, `marks.ts`,
  `Marks.java`
- Goods in the yards are no longer part of the map picture but are drawn one by one.
