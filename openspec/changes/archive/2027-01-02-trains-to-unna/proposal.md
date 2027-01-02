# Proposal

Issue: #623, #641
Version: minor

## Why

Trains passed the town of Unna without stopping (part of #585). Looking at the town, Marc also found the station there wrong: houses stood on the tracks where the real platforms have roofs, and there was far too much grass around it (point 44 of his list, 2027-01-02).

## What Changes

- A fourth regional train runs between Mühlhausen and Unna by way of Uelzen, once every four minutes. It turns round at both ends and takes players along.
- Unna gets two platforms with glass roofs, one beside the station square and one between the tracks. The train stops at the first one.
- There is gravel between the tracks and a paved square with trees and benches in front of the station, instead of grass.
- One can enter the station building of Unna, which has a hall with the board of departures like the other stations.
- Board, phone app and announcements know the new line. Where a train turns round, the board names the end of its line.

### Assumptions (not yet confirmed by the owner)

- The train turns round in the station, as the town has no room for a loop, and runs at about 165 km/h, faster than the other trains, so that it is back after one period of the timetable.
- The platforms lie east of the station building, as in reality, where nothing hides them.
- The roofs are made of glass, so that one sees the train and the people below them.
- The times of other trains moved by up to half a minute or more, to keep all of them apart.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trains`: the line to Unna.
- `village-map`: the platforms and the square in Unna.

## Impact

- **Map**: `loop.py`, `railway.py`, `build_map.py`, `station_unna.json`; `world.json` has `shuttle`. Eight roofs that were houses are gone, so the houses of Unna after them get lower numbers; those of Mühlhausen and Uelzen keep theirs.
- **Frontend**: `trains.ts`, `station.ts`, the timetable. The server is not affected.
