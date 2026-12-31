# Proposal

Issue: #355

## Why

Marc wants to give players money in the admin menu.

## What Changes

- The admin menu of the game gets a section "Taler schenken": choose a player, choose how many, give.
- The same is possible in the admin area, in the view of a player.
- Whoever is in the village gets the Taler at once and reads so; everybody else at their next visit.
- The log says who gave how many to whom.

### Assumptions (chosen without asking, easy to change)

- Only admins may do it, not moderators. Admins may also give themselves Taler.
- 1 to 10,000 Taler at once. They cannot be taken away again.
- The player is not told which admin it was.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `admin-area`: admins give Taler to players.
- `village-shop`: gifts count towards the Taler of a player.

## Impact

- **Backend**: `UserController`, `Accounts`, `Village`, migration `V13__gifts.sql` with one column.
- **Frontend**: new `admin/gift.ts`, `admin-area/players.ts`, the saved game and its balance.
- **Dependencies and settings**: none.
