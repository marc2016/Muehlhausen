# Proposal

Issue: #453

## Why

Street photos and the aerial images show rows of large trees along the country roads around the village. In the game these roads lay bare between the fields, with a dashed line in the middle that they do not have. The owner chose this as the first of six changes after the street photos.

## What Changes

- Trees stand along the Heerener Straße north and south of the village, the Mühlhauser Berg, the Nordlünerner Straße and the Uelzener Dorfstraße, where the aerial images show them. The woods west of the Nordlünerner Straße are there too.
- Outside the village these roads, except for the Uelzener Dorfstraße, have a white line along each edge and none in the middle.
- The street lamps on those stretches are gone.

### Assumptions (not yet confirmed by the owner)

- The northern Nordlünerner Straße has no photo; its lines come from the aerial image.
- There are no lamps between the fields, as none is to be seen on the photos.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: avenues and lines at the edge of country roads.

## Impact

- **Map**: new `tools/map/avenues.py` and `source/avenues.json`; `world.json` gets about 590 plants and the list `edged`.
- **Frontend**: `map.ts` draws the lines.
