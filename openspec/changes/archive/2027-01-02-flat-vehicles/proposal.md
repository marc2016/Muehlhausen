# Proposal

Issue: #626
Version: patch

## Why

Vehicles look like 3D models seen from above, while people, animals and houses are flat pixel art. Marc tried three looks in a demo and chose the one that is flat and still turns softly, for all vehicles ("Fahrzeuge alle weich machen").

## What Changes

- All vehicles are seen almost from the side, in flat colours and with a small shadow, and still turn in 32 directions. This goes for cars, lorries, farm machines, trailers, carriages, helicopters, boats, bicycles and skateboards, also for those of other players, the traffic, the post, the winter service and the motorway.
- Whoever rides on or sits in a vehicle is the flat pixel figure as on foot, with a helmet where one is worn.
- Trailers, loads, lights, horses and the rope of the tow truck follow the new pictures.
- Vehicles that point up or down the screen are in the way only where they are seen.
- Their pictures are drawn two to five times faster, which helps older phones.
- Trains, goods on the ground and the submarine stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: how vehicles and the people in them look, and where vehicles are in the way.

## Impact

- **Code**: `frontend/src/vehicles/` (`model.ts`, new `squash.ts` and `bust.ts`, `fleet.ts`, `rider.ts`, `highway.ts`), `frontend/src/map/` (`post.ts`, `service.ts`, `clearing.ts`, `art.ts`)
- **Server**: none
