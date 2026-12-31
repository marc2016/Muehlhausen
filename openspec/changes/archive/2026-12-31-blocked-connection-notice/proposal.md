# Proposal

Issue: #288

## Why

Behind a reverse proxy that does not let WebSockets through, the game runs but everybody plays alone. It only said "Offline" in small letters, on phones not at all, so nobody understood why players did not see each other.

## What Changes

- When the server answers but the connection to the other players fails twice in a row, the game says so in words and names the usual cause. The message goes away once the connection succeeds.
- The guide for the server names the switch in Nginx Proxy Manager.

## Capabilities

### Modified Capabilities

- `multiplayer`: the game also says when only the connection to the others fails.

## Impact

- **Code**: `frontend/src/online/connection.ts` and its test.
- **Documentation**: `deploy/README.md`.
