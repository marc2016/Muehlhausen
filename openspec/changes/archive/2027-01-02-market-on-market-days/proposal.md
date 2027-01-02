# Proposal

Issue: #704
Version: patch

## Why

The stalls of the weekly market stand on the market place of Unna day and night. The owner wants the market there only on market days.

## What Changes

- The stalls and those who sell there are on the market place on Tuesdays and Fridays from 7 to 14 o'clock, by the clock of the game. These are the days and hours of the real market, as the chamber of commerce in Dortmund lists them.
- At all other times the place is free: nothing is drawn, nothing is in the way and nothing is for sale.

### Assumptions (not confirmed by the owner)

- On public holidays there is no market, and it is not moved to another day.
- The stalls come and go at once, without anybody building them up.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `market-shops`: the stalls of the weekly market have days and hours.

## Impact

- **Frontend**: new `frontend/src/map/weekly.ts`; `GameMap`, `Painter` and `MapScene` show and hide the stalls.
- **Map, backend**: none.
