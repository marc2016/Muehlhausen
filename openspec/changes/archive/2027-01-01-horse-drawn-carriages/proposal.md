# Proposal

Issue: #471

## Why

Marc wants a horse-drawn carriage as a vehicle, to drive or to ride along in. After seeing pictures he chose all three that were proposed, and the one on runners for the snow.

## What Changes

- An open carriage and a covered wagon with two horses each, and a small one with one horse. The player drives them like other vehicles, on streets, tracks and fields.
- The horses trot while the carriage moves, and their hooves are heard.
- While snow lies, the open carriage has runners instead of wheels.
- A second player can ride along: on the bench of the open carriage, on the box of the others.
- The maps can show carriages.

Riding along with a coachman, who keeps to tracks and avoids the town and the B1, is #476.

### Assumptions (not yet confirmed by the owner)

- Carriages are slower than cars on streets and faster than most of them on fields.
- The horses belong to their carriage: they cannot be taken out, and need no food or rest.
- The key for the horn lets the horses neigh.
- One stands near the start, one on the farm beside the horses and two along the track beside their pasture.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: carriages with horses.

## Impact

- **Code**: `vehicles/carriage.ts` (new), `vehicles/fleet.ts`, `vehicles/model.ts`, `vehicles/rider.ts`, `vehicles/kinds.ts`, `vehicles/parked.ts`, sounds, map filter and help texts.
- **Messages**: none are new.
