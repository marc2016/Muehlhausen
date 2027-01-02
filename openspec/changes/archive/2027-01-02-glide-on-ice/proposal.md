# Proposal

Issue: #695
Version: minor

## Why

On the frozen lake the player stops at once when they let go, as on a street. Marc wants to glide a little when walking on ice.

## What Changes

- On ice the player on foot glides on for a few metres after stopping, further after sprinting, and drifts when changing direction.
- Whoever runs onto the ice takes their way along; on land everything stays as it is.
- The rink of the test ground behaves the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: how walking on the ice of the lake feels.

## Impact

- **Code**: `frontend/src/map/` (`icewalk.ts`, `player.ts`), `frontend/src/MapScene.ts`, `frontend/src/TrackScene.ts`
- **Server**: none
