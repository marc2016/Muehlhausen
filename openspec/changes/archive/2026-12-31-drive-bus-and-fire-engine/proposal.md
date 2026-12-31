# Proposal

Issue: #71, #72

## Why

After the combine harvester the owner wants the other vehicles of #10 too: the bus and the fire engine.

## What Changes

- Buses stand at the stop in the Werler Straße and near the start, fire engines at the station of the volunteer fire brigade and near the start. The player drives them like the other vehicles.
- The blue lights of a fire engine can be switched on and off with L or a button. Other players see them. The horn is a siren.

### Assumptions (not yet confirmed by the owner)

- The bus has no passengers and no timetable, the fire engine no missions.
- The blue lights stay on when the driver gets out.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: adds buses and fire engines.

## Impact

- **Code**: two models in `frontend/src/vehicles/`, blue lights in the fleet, sounds of both vehicles.
- **Protocol**: what a player drives may carry `blue: true`.
