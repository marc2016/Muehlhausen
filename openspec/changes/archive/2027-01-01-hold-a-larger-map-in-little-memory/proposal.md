# Proposal

Issue: #584
Version: patch

## Why

With the town of Unna (#404) the map becomes 5312 instead of 3136 metres wide. The game keeps the pictures that describe the ground (land, edges, pavements) unpacked as a whole: 72 MB today and about 122 MB then, once for the game and once more for each helper that paints. Phones should not pay that.

## What Changes

- The numbers of these pictures are kept in small squares, and squares with the same content are kept once. Measured on the map of today this takes 9 MB instead of 72 MB, for each copy.
- The map looks the same, pixel for pixel.
- The files that the browser loads stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map-view`: what the ground takes of the memory is limited.

## Impact

`frontend/src/map/` (`files.ts`, `files.worker.ts`, `map.ts`, `painter.ts`, `paint.ts`), the scene and the viewer that hand the pictures on, `tools/map/preview/`, and the tests that build a `GameMap`. No change to the server, to saved games or to `tools/map/build_map.py`.
