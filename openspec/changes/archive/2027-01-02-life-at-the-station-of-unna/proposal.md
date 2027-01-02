# Proposal

Issue: #659
Version: minor

## Why

The station of Unna has platforms, roofs and a tunnel, but nothing happens there between two trains. Marc agreed to a proposal that gives it atmosphere (2027-01-02).

## What Changes

- A kiosk in the tunnel sells coffee, rolls and cake.
- Ticket machines, litter bins and lamps with warm light stand on the platforms and at the tunnel.
- Boards show the next train, and the clocks on all platforms show the time.
- Announcements with a gong, a whistle before the doors close, and the squeal of brakes at every station.
- People with suitcases come out of the station, walk through the tunnel, wait and get in; others get out.
- Pigeons sit on the roofs and fly a round when a train comes.

## Capabilities

### New Capabilities

- `station-life`: what goes on at the station of Unna between the trains

## Impact

`frontend/src/map/stationLife.ts`, `stationThings.ts`, `trains.ts`, `MapScene.ts`, `frontend/src/sound/`, `frontend/src/play/goods.ts`, `tools/map/source/station_unna.json`.
