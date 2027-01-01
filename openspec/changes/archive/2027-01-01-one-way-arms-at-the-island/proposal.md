# One-way arms beside the island in the Heerener Straße

Issue: #505
Version: patch

## Why

At the island where the Bruchstraße meets the Heerener Straße, cars drive both arms in both directions. In the real village the western arm leads south only and the eastern one north only.

## What Changes

- The map names one-way streets: both arms beside the island.
- Everybody who drives by themselves keeps to them: cars, buses, taxis, the post, sweepers and the winter service.
- Neither arm has a line in the middle.

## Capabilities

### Modified Capabilities

- `traffic`: one-way streets
- `village-map`: one-way streets without a line in the middle

## Impact

- `tools/map/source/markings.json`, `tools/map/markings.py`, `tools/map/build_map.py` and the built map
- The code that keeps to one-way streets came with #504
