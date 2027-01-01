# Proposal

Issue: #548
Version: patch

## Why

The owner looked at a garden and saw that its pool, like all pools, seems to cast a shadow, which makes no sense. Pools should also have different shapes. The poles of the trampoline beside it look odd, and the net around it is missing.

## What Changes

- Pools are let into the lawn and cast no shadow. They are round, oval, kidney-shaped, rectangular, L-shaped or like an eight, with a rim of slabs, sandstone or planks.
- The large pool from the aerial images is as long as the place that it blocks.
- In winter a sheet covers the pools, and snow lies on it only when there is snow.
- Trampolines stand on bent legs, with six upright poles and a net all around. Snow lies on them in winter.

### Assumptions (not yet confirmed by the owner)

- Which pool has which shape and rim; real pools that the aerial images show as round get other shapes, too.
- The remark on one trampoline goes for all of them.

## Capabilities

### Modified Capabilities

- `village-map`: pools without shadows in several shapes, trampolines with a net.

## Impact

- **Code**: new `frontend/src/map/gardenArt.ts` with the pictures, used in `map.ts`; the old pictures leave `houses.ts`. Map data and server stay as they are.
