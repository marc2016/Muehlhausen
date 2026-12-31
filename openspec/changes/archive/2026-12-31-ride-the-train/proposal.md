# Proposal

Issue: #330

## Why

The regional train stops at both stations, but nobody can get on, and the station buildings are closed. The owner asked for it to be built.

## What Changes

- On the platform the player gets into the standing train of the loop with a button, rides along and gets off at any stop.
- The game announces the next stop on the way and says when one can get off. A train does not wait for anyone, since it runs by the clock.
- Both station buildings are open. Inside are a waiting hall, a ticket counter and a board with the next departures, which counts down.
- Other players on a train are not drawn as figures on its roof; only their name goes along with it.

### Assumptions (not yet confirmed by the owner)

- Riding is free and needs no ticket.
- Trains on the main line leave the map, so nobody can get into them. The button is there all the same and tells when the next train of the loop leaves.
- During the ride one sees the train from outside, as with buses.
- A horse on the lead cannot come along.
- Passengers of the village who wait and get on are a separate issue.

## Capabilities

### Modified Capabilities

- `trains`: getting in, riding along, getting off.
- `house-interiors`: the station buildings are open.

## Impact

- **Frontend**: `map/trains.ts` knows the stops, new `map/stationHall.ts`, additions to `MapScene.ts` and `HouseScene.ts`.
- **Backend**: none.
