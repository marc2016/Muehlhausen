# Proposal

Issue: #658
Version: minor

## Why

At the station of Unna a tunnel leads to both platforms, and one cannot get onto them from the street (Marc, 2027-01-02). On the map the southern platform was open towards the square, and the tunnel that the data have led past both of them.

## What Changes

- The tunnel opens to the square with its name above the way in, and steps lead from it up to each platform.
- Railings close the platforms and the tracks towards the square and the street.
- Whoever walks through the tunnel sees it from inside, with tiles and lamps, while the trains go on above.

## Capabilities

### Modified Capabilities

- `village-map`: a tunnel leads to the platforms of Unna

## Impact

`tools/map/source/station_unna.json`, `tools/map/build_map.py`, `frontend/src/map/underpass.ts`, `map.ts`, `MapScene.ts`.
