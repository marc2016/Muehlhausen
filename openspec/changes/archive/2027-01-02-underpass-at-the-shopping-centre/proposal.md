# Underpass at the shopping centre of Unna

Issue: #717
Version: minor

## Why

At point 37 of the map from above (x -2482, y 1189) the user noted: here is an underpass for pedestrians. The game has a railway bridge there, below which one walks unseen, and the map from above draws no bridges, so the way seems to cross four tracks on the level.

## What Changes

- The way below the tracks north of the shopping centre is a tunnel for pedestrians, open at both ends: its lid lifts for whoever walks through, and inside are tiles and lamps, as in the tunnel of the station.
- The map from above draws railway bridges and the lids of tunnels.

## Capabilities

### New Capabilities

### Modified Capabilities

- `village-map`: a second tunnel for pedestrians in Unna, and bridges in pictures from afar.

## Impact

`tools/map/build_map.py` and `source/station_unna.json` (the tunnel), `frontend/src/map/underpass.ts`, `map.ts`, `standing.ts`, the map files.
