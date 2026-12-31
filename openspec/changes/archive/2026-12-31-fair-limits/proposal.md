# Proposal

Issue: #161

## Why

The server limits sign-in attempts, admin codes and connections. The limits should meet whoever reaches them and leave other players alone.

## What Changes

- Wrong passwords are counted apart for browsers that know the account, for whoever is signed in, and for all others.
- Wrong admin codes are counted for each account, and for requests for notes as well.
- One account can be in the village five times, for example on a phone, a tablet and a computer.
- A connection that sends far more than a game does is closed.
- After a player changed the password, open connections of their other browsers end as well.

### Assumptions (chosen without asking, easy to change)

- Five connections for each account, 1,000 messages in ten seconds, 100 wrong codes in requests for notes in 15 minutes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `accounts`: how attempts are counted, and a known browser.
- `multiplayer`: places for each account and the number of messages.
- `admin-notes`: a limit for wrong codes.

## Impact

- **Code**: `Accounts`, `AccountController`, `NoteController`, `Village` and `OnlineConfig` on the server. The game needs no change.
- **Database**: no change.
- **Cookies**: a second one, `muehlhausen-browser`, which signs nobody in.
