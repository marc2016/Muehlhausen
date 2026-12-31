# Proposal

Issue: #41

## Why

Some pages may not open connections, for example the preview in Safari. The browser then throws an error instead of reporting a closed connection, and the map never appears.

## What Changes

- The game treats a forbidden connection like a missing server and goes on alone. It does not try again, because the answer would be the same.

## Capabilities

### Modified Capabilities

- `multiplayer`: playing without a server covers forbidden connections too.

## Impact

- **Code**: `frontend/src/online/connection.ts` and its test.
