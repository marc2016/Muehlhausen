# Proposal

Issue: #107

## Why

Marc wants players to build their own avatar when they create an account. So far everybody sees the same figure as their own, and the server's number of a player decides what others look like.

## What Changes

- After registering, a builder opens before the game: skin, beard, glasses, hair, clothes, hat and scarf, with a figure that can be turned, and a button for a random one.
- The figure belongs to the account. The player and all others see it, on foot, in houses and in vehicles.
- It can be changed at any time from the bag, also without a server; then it stays in the browser.

### Assumptions (chosen without asking, easy to change)

- Accounts from before are asked once too, at their next visit. Whoever puts it off is asked again next time and plays with the former figure until then.
- All choices are free for everybody; nothing has to be earned, and nothing asks for a gender.

## Capabilities

### New Capabilities

- `avatars`: building, changing and keeping the player's figure.

### Modified Capabilities

- `multiplayer`: others wear what they chose.

## Impact

- **Code**: new `frontend/src/avatar/`, more parts for `person` in `map/art.ts`, `MapScene`, `HouseScene`, `TitleScene`, the bag and `Fleet`; new `AvatarController` and a message in `Village`.
- **Database**: new table `avatar` with its own migration.
