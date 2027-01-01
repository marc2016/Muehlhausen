# Proposal

Issue: #556, #559
Version: minor

## Why

The track west of the street In den Bruchgärten ends at the edge of the wood. In reality it goes on through the wood and over the Mühlenbach to the sports ground. OpenStreetMap lacks that part. The owner marked where it ends now and where it should lead.

The owner also wants the field track south of the Uelzener Dorfstraße gone (x 92, y 1026).

## What Changes

- A path leads on from the end of the track, along its course in the aerial image, to the corner of the sports ground.
- A small wooden bridge with handrails carries it over the Mühlenbach.
- The field track south of the Uelzener Dorfstraße, a dead end, goes; the field takes its place.
- Nothing grows on the path. Away from it the map stays as it is.

## Capabilities

### Modified Capabilities

- `village-map`: ways that OpenStreetMap lacks are added by hand, and unwanted ones left out.

## Impact

- **Map**: new file `tools/map/source/ways.json`, read by `build_map.py`; the map is built again.
