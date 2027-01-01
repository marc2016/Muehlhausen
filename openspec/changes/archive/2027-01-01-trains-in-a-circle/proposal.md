# Proposal

Issue: #495
Version: minor

## Why

Trains left the map, and whoever sat in them had to get off. The owner wants players to ride in a circle: the line to Hamm, which ran out of the map in the north, is to be connected to the station Mühlhausen Nord. Trains without players may come from outside and leave again, and a steam train is to pass now and then.

## What Changes

- The line to Hamm is led to the main line in a wide bend west of Uelzen, and a new link leads from it to Mühlhausen Nord. Together with the east of the loop, which gets a second track, this makes a large loop by way of all three stations.
- Regional trains go round the large loop in both directions and round the small one as before. They never leave the map, so players can stay in them as long as they like.
- Freight trains come in from outside and leave again, on the main line and to and from Hamm. They do not stop.
- A steam train with smoke, sound and lit coaches takes the place of a freight train of the main line about every eight minutes. The owner approved its look from pictures.
- Mühlhausen Nord gets a second platform.

### Assumptions (not yet confirmed by the owner)

- Where a train goes does not depend on who sits in it, because all players see the same trains by the clock. So the trains that stop always go round, and those that leave do not stop.
- The steam train takes no players along.
- The line to Hamm no longer runs on to Unna at the left rim of the map, as it does in reality.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trains`: the timetable, riding and the steam train.
- `village-map`: the large loop and the second platform in the north.

## Impact

- **Map**: `loop.py`, `loop.json`, `station_north.json` and `build_map.py`; `world.json` has `loops` and `through` instead of `loop` and `branch`.
- **Frontend**: `trains.ts`, `train.ts`, sounds and the board in the station hall. The server is not affected.
