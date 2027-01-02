# Proposal

Issue: #649, #542
Version: patch

## Why

The hitched semi-trailer in the industrial estate does not move when the player drives it: a street lamp stands right under the tractor unit. And in rare cases a car stands beside a burst pipe for minutes, which also turns a unit test red now and then.

## What Changes

- No vehicle is parked on top of a lamp, a tree or anything else that would hold it in its place. This also frees a tractor in front of a barn, two vans and the tank trailer.
- The hitched semi-trailer stands on the other side of the street, where nothing is in front of it.
- A car that has begun to swing out around a hole and then has to let somebody pass goes back into its lane instead of standing half in the other one.
- The test of the burst pipe always draws the same cars, among them those that stood for minutes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `traffic`: cars get back into their lane while they wait beside an obstacle.
- `vehicles`: parked vehicles can drive off.

## Impact

- **Code**: `frontend/src/vehicles/parked.ts`, `frontend/src/vehicles/traffic.ts`
- **Server**: none; the vehicles keep their number and order
