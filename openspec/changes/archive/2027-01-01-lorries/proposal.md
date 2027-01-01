# Proposal

Issue: #452

## Why

The bus and the tow truck are the largest vehicles on the road, and the lorries in the industrial estate are only scenery. Marc wants a larger lorry to drive and, after seeing pictures, chose all three that were proposed.

## What Changes

- A box lorry with three axles, near the start and in the industrial estate.
- A tipper with four axles whose body goes up and pours out soil. It gets new soil at heaps of soil and sand.
- A tractor unit that pulls semi-trailers: curtain, container, tank and timber. They are hitched like other trailers, but the tractor unit backs under them.
- The maps can show lorries.

### Assumptions (not yet confirmed by the owner)

- Lorries stand mostly in the industrial estate, where there is room for them.
- Soil that was tipped out lies there for five minutes, in the way of nobody, and is seen only by who was there.
- No jobs or Taler for lorries yet.

## Capabilities

### Modified Capabilities

- `vehicles`: three kinds of lorries and semi-trailers.

## Impact

- **Code**: `vehicles/lorry.ts` (new), `vehicles/fleet.ts`, `vehicles/drive.ts`, `vehicles/kinds.ts`, `vehicles/parked.ts`, sounds, map filter and help texts.
- **Messages**: none are new. The raised body is told as `work`.
