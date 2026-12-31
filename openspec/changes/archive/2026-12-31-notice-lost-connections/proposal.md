# Proposal

Issue: #157

## Why

A connection that dies without being closed, as usual on a phone, goes unnoticed: the game keeps saying "2 online" while the others stand still. And whoever is turned away reads only "Offline", without the reason.

## What Changes

- If nothing arrives for 45 seconds, the game closes the connection, shows "Offline", removes the others and connects anew.
- A message says when the village is full, or when the account is there too often already. It stays until there is room or the player taps it.
- Whoever is no longer signed in comes back to the sign-in, which says why. This also happens when the server refuses to save for that reason.

### Assumptions (chosen without asking, easy to change)

- While the village is full, the game goes on alone and keeps trying.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer`: silent connections, and the reasons for being offline.
- `saved-games`: what happens when the server refuses to save.

## Impact

- **Code**: `online/connection.ts`, `online/notice.ts`, `account/account.ts`, `account/gate.ts`, `TitleScene.ts`, `play/saves.ts`. The server stays the same.
