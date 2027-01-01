# Show contacts in the phone and teleport to them

Issue: #286

## Why

The owner wants an app "Kontakte" from which the player can be led to somebody or teleport there.

## What Changes

- The app "Freunde" is called "Kontakte". It is the same list, and nobody loses an entry.
- Each contact who is in the village has two buttons: "Hinführen" as before, and "Teleportieren", which puts the player next to them at once.
- So all players can teleport, but only to their contacts. Teleporting to any place on the map stays for admins.

## Capabilities

### Modified Capabilities

- `friends`: the name of the app and the second button
- `teleport`: players may teleport to their contacts

## Impact

- `frontend/src/friends/panel.ts`, `MapScene.ts` and `style.css`. The server does not change.
