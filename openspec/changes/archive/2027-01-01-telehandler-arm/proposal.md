# Let the telescopic loader lift, stack and load

Issue: #611, #614
Version: minor

## Why

The telescopic loader only drove around. Its arm should do what it is made for.

## What Changes

- The bucket makes room for a fork. The arm lifts, lowers and extends; the player can also raise
  it all the way at any time.
- It takes round bales of straw and hay, wrapped bales, and everything a forklift takes except
  containers. Bales are carried, set down and stacked up to three high.
- Bales go onto the trailer for bales and off again; pallets and bales go onto the large open
  trailer. A forklift can load pallets there too.
- The stacks of bales on the farms are single pieces now. A second loader stands on the dairy farm.
- The same vehicles are parked in summer and in winter again (#614).

## Impact

- Specifications: `forklifts`, `vehicles`, `village-marks`
- Code: `frontend/src/vehicles/harvesters.ts`, `wares.ts`, `cargo.ts`, `opentrailer.ts`, `freight.ts`,
  `frontend/src/farm/harvest.ts`, `marks.ts`, `Marks.java`
