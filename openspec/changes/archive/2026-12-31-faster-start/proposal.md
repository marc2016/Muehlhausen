# Faster start

Issue: #109

## Why

With more vehicles in the village and the deer families, starting took about four times as long as before. Every place considered for an animal was measured against every vehicle.

## What Changes

- Vehicles far from a place are skipped before anything is measured.
- Places for deer are checked for obstacles last, after the cheap checks.
- Animals and vehicles stand where they stood before.

## Capabilities

### Modified Capabilities

- `map-view`: starting does not depend on the number of vehicles

## Impact

`frontend/src/vehicles/drive.ts`, `frontend/src/vehicles/fleet.ts`, `frontend/src/map/animals.ts`.
