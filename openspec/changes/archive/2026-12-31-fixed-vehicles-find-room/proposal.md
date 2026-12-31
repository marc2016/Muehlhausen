# Fixed vehicles find room

Issue: #188

## Why

The tow truck near the start was missing, because something on the map had taken its place. `parked()` leaves such a vehicle out without a word. The rescue helicopter got lost the same way when benches were put into the gardens.

## What Changes

- The tow truck stands a few metres further north on the same pavement, the rescue helicopter a few metres further east.
- A test puts all vehicles on the real map and fails if one with a place of its own is missing.

## Impact

- Specs: `vehicles`
- Code: `frontend/src/vehicles/parked.ts`, `village.test.ts`, `frontend/src/map/png.fixture.ts`
