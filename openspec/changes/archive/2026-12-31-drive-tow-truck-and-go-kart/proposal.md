# Proposal

Issue: #83, #84

## Why

The owner wants go-karts to sit in and drive, and a tow truck that really pulls ordinary vehicles onto its bed and takes them away. The owner approved the drawings of both.

## What Changes

- Go-karts stand near the start and in the car park of the sports ground. They are quick on streets, turn tightly and are slow on grass.
- Tow trucks stand near the start and in the car park on the Hellweg. With a car behind the standing truck, F or a button lowers the bed, and a winch pulls the car up. The truck drives away with it and puts it down elsewhere in the same way.
- Other players see the car go up, drive along and come down.

### Assumptions (not yet confirmed by the owner)

- The tow truck takes cars, patrol cars and go-karts, one at a time, but no tractors, buses, bicycles or skateboards.
- Towing has no missions and no reward.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: adds go-karts and tow trucks.
- `multiplayer`: a car on a tow truck is shown to others.

## Impact

- **Code**: two models and the steps of loading in `frontend/src/vehicles/`, the fleet, sounds, button and help.
- **Protocol**: what a player drives may carry `load` with the number of the car, how far it is up and whether it points backwards. Server and frontend have to be updated together, as with every such field.
