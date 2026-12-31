# Proposal

Issue: #37

## Why

The owner wants to teleport on the map as an admin, for example to check a place or to leave a note there without walking through the whole village.

## What Changes

- For admins, a tap on the large map of the village (#52) takes the player to that place, also out of a vehicle or a house.
- Players who are no admins still only look at the map.

### Assumptions (not yet confirmed by the owner)

- The player goes at once, without a further question.
- Admins are those who may leave notes (#32); there is no second sign-in.

## Capabilities

### New Capabilities

- `teleport`: how admins move to another place at once.

## Impact

- **Code**: `frontend/src/map/village.ts` lets admins choose a place; the notes tell the map when an admin plays.
- **Server**: unchanged.
