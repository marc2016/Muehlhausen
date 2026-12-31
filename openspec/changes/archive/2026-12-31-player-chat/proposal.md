# Proposal

Issue: #245

## Why

Marc wants the players on his server to be able to write to each other. Until now they only see each other walk. Because registering is open to everybody, a chat also needs means against insults and floods from the first day.

## What Changes

- Players in the village write to everybody who is there. On phones the chat is a tile in the menu, on large screens a button beside the clock; Enter opens it, too.
- A new message appears for some seconds over the map. A mark on the menu says that something was missed.
- Moderators mute a player for an hour, a day or 30 days, in the chat or in the admin area. That also takes the player's messages out of all open games.
- Every player can hide single players for themselves.
- The server limits how fast an account writes and how long a message is.
- Messages are plain text. The server passes them on and forgets them.

### Assumptions (chosen without asking, easy to change)

- One chat for the whole village, no private messages and no speech bubbles.
- Whoever joins later does not see what was written before.
- Five messages in ten seconds, 200 characters each.
- A mute always ends by itself. Whoever shall never come back is blocked instead.
- Whom a player hides is kept in their browser, not on the server.

## Capabilities

### New Capabilities

- `chat`: writing to each other, and what protects players from others.

### Modified Capabilities

- `accounts`: moderators may also mute players.

## Impact

- **Backend**: new `Chat`; new messages in `Village`; muting in `UserController`; migration `V10__mute.sql` with one column.
- **Frontend**: new folder `chat/`; changes in `connection.ts`, `hud.ts`, `MapScene.ts`, the menu and the admin area.
- **Dependencies and settings**: none.
