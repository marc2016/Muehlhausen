# Proposal

Issue: #554
Version: minor

## Why

The bicycle in the racks at the stations is only drawn. Marc wants a real one there, at his point 21 (Mühlhausen Nord) and at every other station.

## What Changes

- Beside the rack of each of the three stations, Mühlhausen, Mühlhausen Nord and Uelzen, stands a bicycle to ride.

### Assumptions (not yet confirmed by the owner)

- One bicycle for each station, each in another colour. The racks with the drawn bicycle stay as they are.

## Capabilities

### Modified Capabilities

- `vehicles`: a bicycle stands ready at every station.

## Impact

- **Code**: `vehicles/parked.ts`. They come last in the list, so that the numbers of the other vehicles stay. The map data does not change.
