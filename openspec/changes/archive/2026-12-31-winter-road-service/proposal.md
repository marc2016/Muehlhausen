# Proposal

Issue: #129

## Why

It snows in winter, but the streets stay as they are. The owner wants them to disappear slowly under the snow, until a vehicle comes that clears them and spreads salt.

## What Changes

- While it snows in winter, the streets slowly turn white.
- Orange winter service vehicles drive around the village on their own all winter, a large truck and a small tractor in turn. Each has a snow blade in front and spreads salt behind.
- Where one has passed, its lane is free, wet and salted, and snow settles again only after a while.
- Everyone in the game sees the same vehicles and the same snow on the streets.

The owner chose both vehicles from pictures, and wants moving vehicles to stop for a player on the street.

### Assumptions (not yet confirmed by the owner)

- Four vehicles are on their way, and each lane is cleared every eight minutes.
- The player cannot get into them. They wait up to a minute for a player in their way; parked vehicles, animals and passers-by are moved aside, as by a train.
- Snow on the street does not make driving harder.
- Paths, yards and private drives are not cleared.

## Capabilities

### New Capabilities

- `winter-service`: vehicles that clear and salt the streets in winter.

### Modified Capabilities

- `village-map`: streets are covered by snow while it snows.

## Impact

- **Code**: new `frontend/src/map/rounds.ts` (the way and its timetable), `service.ts` (the vehicles), `streetsnow.ts` (the snow on the streets) and `frontend/src/vehicles/service.ts` (their shapes), used by `MapScene.ts`. The server stays as it is.
