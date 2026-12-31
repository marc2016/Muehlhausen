# Music by time of day

Issue: #366

## Why

The background music followed only the season, so the same piece was heard at noon and in the middle of the night. It should fit the hour as well.

## What Changes

- Each season has four pieces: for the morning (from 5), the day (from 10), the evening (from 17) and the night (from 22). The four pieces so far are those for the day; twelve are new.
- The clock of the village decides, also when an admin sets it.
- When the time of day or the season changes, the piece fades away and the next one begins.
- The music goes with the clock inside houses too.

## Capabilities

### Modified Capabilities

- `sound`: the background music follows the time of day as well as the season

## Impact

`frontend/src/sound/`: the pieces move to `pieces.ts`, `music.ts` changes between them. The server does not change, and nothing has to be downloaded.
