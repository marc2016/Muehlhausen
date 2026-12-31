# Proposal

Issue: #379

## Why

In winter the whole village is white and its hills are real, but nobody can slide down them. The owner wants sledging in the game.

## What Changes

- A wooden sled is in the bag of every player. In winter it slides down slopes by itself: the steeper, the faster. On level ground it comes to rest.
- The player steers, brakes with the feet and pushes off on level ground, but has to walk back up.
- The map leads to the sledging slope: in winter it is a place on the Mühlhauser Berg.

### Assumptions (not yet confirmed by the owner)

- The sled is there from the start and costs nothing. One player sits on it, with a helmet.
- Running into something stops the sled and does no harm.
- Cleared streets brake the sled; white ones do not.

## Capabilities

### Modified Capabilities

- `vehicles`: the sled.
- `navigation`: the slope as a place in winter.

## Impact

- **Code**: `vehicles/sled.ts`, `vehicles/fleet.ts`, `vehicles/pocket.ts`, `gear/`, `navigation/places.ts`, `MapScene.ts`.
- **Messages**: the sled is one more device and one more vehicle from the bag. The server needs no change.
