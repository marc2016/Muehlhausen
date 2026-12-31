# Proposal

Issue: #244

## Why

Players see each other in the village but cannot tell who is who. The owner wants names above the players.

## What Changes

- Everybody sees the nickname of every player above the figure, also above vehicles, umbrellas and tents.
- The names have the same size at every zoom, and night and weather do not cover them.
- The own figure has its name, too.
- A name that an admin changes is right for everybody at once.

### Assumptions (not yet confirmed by the owner)

- The own name is shown as well.
- Villagers have no names above them.
- Pictures taken with the camera show no names.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer`: players see each other's names.

## Impact

- **Server**: the message `looks` also carries the nickname. It never carries the mail address.
- **Code**: new `frontend/src/online/names.ts`; `MapScene.ts`, `others.ts`, `fleet.ts`, `Village.java`.
- Nicknames, which only moderators and admins could see so far, become visible to every player who is signed in.
