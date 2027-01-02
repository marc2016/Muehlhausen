# Proposal

Issue: #664
Version: minor

## Why

The platforms of Unna are narrow, the steps of the tunnel sit at their tips like grey boxes, and the tracks lie open towards the square and the street. Marc (2027-01-02) wants the station to look natural, with wider platforms into which the steps fit and fences where one could walk onto the tracks; it may differ from the real station. He agreed to the proposal in pictures.

## What Changes

- The platform at the square is nearly twice as deep. The far one becomes an island between two tracks, with an edge on both sides.
- The steps of the tunnel come up inside the platforms, between low walls with railings, and the platform leads past them on both sides.
- A green fence of bars stands along the square, behind the platform at the square, along the street to the rim of the station, and north of the tracks. The tunnel reaches two metres further south and meets the fence.
- The sidings end at buffer stops, and each platform shows its own number.

## Capabilities

### Modified Capabilities

- `village-map`: the platforms of Unna are wide, hold the steps of the tunnel, and fences keep people off the tracks

## Impact

`tools/map/source/station_unna.json`, `tools/map/build_map.py`, `tools/map/test_map.py`, `frontend/src/map/station.ts`, `underpass.ts`, `houses.ts`, `map.ts`, `stationLife.ts`, the files of the map.
