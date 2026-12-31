# Proposal

Issue: #4

## Why

Mühlhausen is meant to be played together, but so far everybody walks through the village alone. The server only reports its version. This change lets players on the map see each other move, and gives later features (cars, errands) a connection to build on.

## What Changes

- The server accepts WebSocket connections at `/api/play`, keeps the position of every player in memory and sends all positions to all players up to ten times a second.
- The game connects when the map opens, sends where the player is, and shows the other players walking, each in clothes of their own.
- The display at the top left shows how many players are online, or that the game is offline.
- Without a server the game stays playable alone, and it reconnects on its own.
- The frontend container forwards the WebSocket connection to the backend.

### Assumptions (chosen without asking, easy to change)

- No accounts, names or chat. They would need rules for what strangers may write.
- All players share one village. The server accepts 50 at once by default; an environment variable changes it.
- Players walk through each other, so that nobody can block a door.

## Capabilities

### New Capabilities

- `multiplayer`: how players are connected and see each other on the map.

### Modified Capabilities

- `platform-runtime`: the frontend also forwards WebSocket connections.

## Impact

- **Code**: new classes in `backend/`, `frontend/src/online/`, small additions to `MapScene.ts` and `map/hud.ts`, one location in the nginx template, more checks in the smoke test.
- **Dependencies**: `spring-boot-starter-websocket` for the backend; none for the frontend.
- **Systems**: a proxy in front of the frontend container must let WebSocket connections through. Where the game is hosted stays open.
