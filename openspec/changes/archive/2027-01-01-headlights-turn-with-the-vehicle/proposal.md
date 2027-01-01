# Proposal

Issue: #608
Version: patch

## Why

When a vehicle turns at night, its headlights turn first and the vehicle follows. Vehicles are drawn in 32 directions, and a new direction is drawn over several frames, while the light already uses the exact angle.

## What Changes

- Headlights and flashing lights follow the direction that the picture of their vehicle shows, for the player, other players, villagers, the winter service and the post.
- A picture that was begun is no longer thrown away when a frame has no time left for it, so that vehicles turn sooner on slow devices.
- Parked vehicles need room among the outdoor furniture of summer and of winter, so that all players number them alike in every season. Without this, the checks on `main` are red.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `day-and-night`: headlights point where the vehicle is seen to point.

## Impact

- **Frontend**: `vehicles/fleet.ts`, `vehicles/model.ts`, `map/service.ts` and `map/post.ts`.
