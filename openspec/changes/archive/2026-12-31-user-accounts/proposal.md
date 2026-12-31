# Proposal

Issue: #43

## Why

Marc wants players to register and sign in before the game, and users to have roles, one of them admin. So far everybody plays without a name, a saved game belongs to whoever knows its code, and one shared code makes admins.

## What Changes

- Players register with a name and a password and sign in before they play. A cookie keeps them signed in.
- There are players, moderators and admins. Admins manage accounts in the game; moderators can block players.
- **BREAKING**: A saved game belongs to an account. The server lets nobody play or save without one. The game of a browser is taken over at the first sign-in, and an old code can still be loaded.
- The admin code makes the first admin. In the game nobody needs it for notes any more; scripts still can use it.
- Without a server, as in the preview, there is no sign-in.

### Assumptions (chosen without asking, easy to change)

- No mail address. An admin sets a new password for somebody who forgot theirs.
- Everybody may register until an admin stops it.
- Names are not shown above the players.

## Capabilities

### New Capabilities

- `accounts`: registering, signing in, roles and managing accounts.

### Modified Capabilities

- `saved-games`: a game belongs to an account instead of a code.
- `admin-notes`: the role decides who may write notes.
- `multiplayer`: only who is signed in gets in.

## Impact

- **Code**: new `Accounts`, `AccountController` and `UserController`, changes in the other controllers and `Village`; in the frontend `account/`, `TitleScene`, the bag and the notes.
- **Database**: new tables with the migration `V2__accounts.sql`. The old saved games stay.
- **Dependencies**: `spring-security-crypto` for hashing passwords.
- **Settings**: `MUEHLHAUSEN_MAX_ACCOUNTS` replaces `MUEHLHAUSEN_MAX_SAVES`. An installation needs no change.
