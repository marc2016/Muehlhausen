# Proposal

Issue: #479
Version: minor

## Why

Marc wants charts with statistics in the admin area. So far it shows only a few numbers of this moment and the new accounts.

## What Changes

- The admin area gets a page "Statistik" for the last 7 days, 30 days or 12 months. Marc chose its charts from a draft: players per day, time played per day, when people play by weekday and hour, how long a visit lasts, popular vehicles, and the accounts in total.
- The server counts visits, time played, players at once and the time at the wheel of each kind of vehicle. It keeps sums only, without names.
- The visits that the log still holds are counted in once, so that the page is not empty at first.

### Assumptions (chosen without asking, easy to change)

- Only admins see the page, as with the log.
- The sums are deleted after 400 days.
- Similar vehicles count together, such as all kinds of cars.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `admin-area`: a page with statistics.

## Impact

- **Backend**: new `Statistics`, used by `Visits`; one request for admins; a migration with four small tables. The message `move` may say what the player drives.
- **Frontend**: `statistics.ts` and `charts.ts` in `admin-area/`; the game tells what is driven.
- **Dependencies and settings**: none.
