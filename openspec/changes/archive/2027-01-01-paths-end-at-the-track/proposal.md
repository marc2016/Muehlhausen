# Proposal

Issue: #546, #574, #575, #576
Version: patch

## Why

Walking through the map, the owner found places where ways meet badly, a bench that stands across its verge into the street, a fire pond without a fence and a strip of grass that is almost cut off.

## What Changes

- Paved paths end at the edge of a sand track instead of lying across it, everywhere on the map.
- At the western end of the Twiete the track goes on to the east in its full width, as on the aerial image.
- The cycle path along the Twiete is three metres wide and lies a little further north, so that about two metres of grass separate it from the street.
- The bench on the Mühlhauser Berg stands along its street. Whoever sits there is seen from the side.
- The fire pond at the Dreishofstraße has a fence all round. The pond is a little smaller, because the streets of the game are wider than the real ones.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: where paths meet tracks, the grass beside the Twiete and the fire pond.
- `benches`: benches that stand from north to south.

## Impact

- **Map**: `build_map.py`, `source/west/village.json` and the map built from them.
- **Frontend**: `bench.ts`, `benchArt.ts`, `map.ts`, and the figure that sits in profile in `art.ts`, `poses.ts` and `pastimeArt.ts`.
