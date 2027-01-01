# Proposal

Issue: #456, #457

## Why

Street photos show what stands beside the roads of the village, and what the narrow railway underpass looks like. The owner chose this as the fourth and fifth of six changes after the street photos.

## What Changes

- The underpass at Heerener Straße gets concrete walls, red and white warning stripes and the sign for priority at its northern traffic light.
- Blue and white posts at the zebra crossings.
- Guard rails and wooden poles along the Werler Straße, a steel railing at Heerener Straße, and yellow direction signs at two junctions.

### Assumptions (not yet confirmed by the owner)

- The poles stand at even distances of 44 metres. The photos show the row, not each place.
- The direction signs name only places and "Bundesstraße", no firms.
- The railing at the bend of the Bruchstraße is left out: stream, wall and house leave no room for it on the map.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the roadside and the underpass follow the street photos.

## Impact

- **Map**: new `tools/map/roadside.py` and `tools/map/source/roadside.json`.
- **Frontend**: `houses.ts` and `map.ts` draw the underpass, the pole, the railing and the yellow sign.
