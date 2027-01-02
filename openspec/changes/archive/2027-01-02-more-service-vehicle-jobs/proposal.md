# Jobs for the tow truck, the bus and the winter service

Issue: #265
Version: minor

## Why

Fire engines, police cars, ambulances and vans have jobs, but whoever gets into a tow truck, a bus or a plough finds nothing to do. The owner was shown nine jobs as pictures and chose all of them.

## What Changes

- **Tow truck**: a car has broken down and goes to a workshop, a badly parked car goes to a car park, a car stuck in the mud is pulled back to the street.
- **Bus**: four stops of a line, a class that wants to go to the lake or another place, a teddy that somebody left in the bus.
- **Winter service**: clear a street, put salt on three smooth places, push away a drift in a dead end. Only while snow lies.

### Assumptions (not yet confirmed by the owner)

- 10 Taler for each job, as for the others; this was written below the pictures.
- The workshop is the nearest hall with a gate in the industrial estate.
- Classes go on trips from 8 to 18 o'clock, also in the holidays.
- Salt falls below about 22 km/h, and a drift needs three pushes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicle-jobs`: jobs of the tow truck, the bus and the winter service.

## Impact

`frontend/src/jobs/`, and small additions to `frontend/src/vehicles/` (`fleet.ts`, `traffic.ts`, `buses.ts`).
