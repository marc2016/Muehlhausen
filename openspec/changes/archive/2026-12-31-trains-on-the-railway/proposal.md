# Proposal

Issue: #80

## Why

The railway line south of the village lies empty. The owner wants trains that run on it regularly, one with passengers and one with freight, and approved pictures of both.

## What Changes

- A red regional train of three coaches and a freight train with a blue engine and six loaded wagons (coal, containers, logs, a tank wagon, sand) run on the two tracks, in both directions. A train starts every minute.
- The trains cross the bridge over the Heerener Straße above whoever is on the street below.
- Whoever is on the track jumps aside, and vehicles are pushed off it. Nobody gets hurt.
- Trains can be heard from some way off and whistle before the level crossing at the Mühlhausener Hellweg and when the player is on the track.

### Assumptions (not yet confirmed by the owner)

- The timetable is invented; the trains do not stop, because there is no station on the map.
- Nobody can get on a train or drive it.

## Capabilities

### New Capabilities

- `trains`: which trains run on the railway line, when, and what they do to those in their way.

### Modified Capabilities

None.

## Impact

- **Code**: `frontend/src/vehicles/train.ts` (models), `frontend/src/map/trains.ts` (timetable and way), the map scene, the fleet, sounds. `frontend/src/vehicles/parts.ts` is the same file as in the pull request for the farm machinery (#69).
- **Protocol and server**: unchanged.
