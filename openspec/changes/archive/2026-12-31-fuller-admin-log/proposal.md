# Proposal

Issue: #322

## Why

Marc wants more in the log of the admin area. It only shows what admins and moderators changed, some of it without details, and nothing of what happens on the server.

## What Changes

- The log also shows visits to the village with their length, new and deleted accounts, signing in and out, changed and forgotten passwords, addresses, passkeys, too many wrong passwords, wrong admin codes and starts of the server.
- Notes, test mails and repeated mails are logged too. Time and weather say what was set.
- The log has a filter for the kind of entry and a search for a nickname.

### Assumptions (chosen without asking, easy to change)

- What players do is kept for 30 days and goes with their account; what admins and moderators do stays 180 days.
- Neither chat messages nor mail addresses, IP addresses or places in the village are logged.
- Only admins see the log, as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `admin-area`: the log keeps more and can be searched.

## Impact

- **Backend**: `AdminLog`, new `Visits`, one line at each logged action, migration `V12__fuller_log.sql` with one column.
- **Frontend**: `log.ts` and `sentence.ts` in `admin-area/`.
- **Dependencies and settings**: none.
