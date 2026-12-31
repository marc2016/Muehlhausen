# Draw better heaps of snow

Issue: #194

## Why

The heaps beside a place cleared with the shovel were a few flat pixels, and bushes in winter were white balls that looked like badly drawn heaps of snow.

## What Changes

- Three heaps with light, shadow and clods lie beside a cleared place, whose edge looks like cut snow.
- Bushes keep green leaves in winter, with snow on top.

## Capabilities

### Modified Capabilities

- `village-marks`: what a cleared place looks like.
- `village-map`: what bushes look like in winter.

## Impact

Only pictures change: `frontend/src/map/art.ts` and `frontend/src/marks/look.ts`.
