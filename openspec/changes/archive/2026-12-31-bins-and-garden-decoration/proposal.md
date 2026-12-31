# Bins and garden decoration

Issue: #182

## Why

Only one house in eight had bins, and apart from their beds the gardens showed little of the people who live there.

## What Changes

- Wherever there is room, houses get bins at their wall: two, three or four of them, or a wooden shed for them.
- Gardens get gnomes, bird houses, bird baths, windmills, lanterns, ponds, benches, rose arches, sundials, canopy swings, fire bowls and hammocks. Water butts stand below downpipes and flower pots beside front doors.
- Lanterns shine at night. In winter snow lies on things and ponds are frozen.

Which house has what is invented. The lid of the organic waste bin is green, after a text of the district of Unna that speaks of green and yellow bins.

## Capabilities

### Modified Capabilities

- `village-map`: bins and decoration

## Impact

`decorate` in `tools/map/build_map.py` runs after everything else and has its own luck for each house, so that nothing else on the map moves. `frontend/src/map/decor.ts` holds the art. Small things may stand in beds, where `garden.ts` keeps the plants in front of them away.
