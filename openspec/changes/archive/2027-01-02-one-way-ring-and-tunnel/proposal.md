# Proposal

Issue: #630, #631, #632
Version: minor

## Why

Marc looked at Unna from above and named three things about the ring around the old town: it is driven against the clock only, with two lanes and in places three; from the Ringtunnel to the Kantstraße it runs in a tunnel, and the town hall and the old post office stand on top of it; and the traffic signs at the Ostring and the Bahnhofstraße still look bad. In the game the ring was a street for both directions on the surface, and at its junctions signs for zebra crossings stood in bunches although traffic lights are there.

## What Changes

- The ring is a one-way street against the clock for the traffic, for buses and for the navigation. Cars use both lanes.
- White lines part two lanes, and three where the aerial images show them. Stop lines go across all of them.
- The ring goes below the ground between its two entrances. Cars drive through the tunnel; above it lies a square on which one walks and cycles, with the town hall and the old post office on top.
- Whoever drives through the tunnel sees it from the inside, while the town above goes dark. Everybody else sees cars disappear into it.
- At traffic lights two broken lines show where to walk, instead of a zebra crossing with its signs. New signs say which way to turn, where not to enter, that the street is one-way, and that a tunnel comes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: lanes, tunnel, crossings and signs of the ring.
- `traffic`: one-way street with two lanes, and the tunnel.
- `vehicles`: driving through the tunnel.

## Impact

- **Map**: `tools/map/` (`ring.py`, `source/town/ring.json`, `build_map.py`, `signs.py`, `join.py`), `frontend/public/map/`
- **Code**: `frontend/src/map/` (`tunnel.ts`, `tunnelview.ts`, `map.ts`, `signs.ts`, `passers.ts`), `frontend/src/vehicles/` (`roads.ts`, `traffic.ts`, `fleet.ts`), `frontend/src/navigation/bycar.ts`, `frontend/src/MapScene.ts`
- **Server**: none
