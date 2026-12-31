# Day and night

Issue: #89

## Why

It is always bright noon in the village, except on New Year's Eve. The owner wants day and night to change, light in the dark, and a menu in which an admin sets the time.

## What Changes

- The sun rises and sets by the date and the clock as in the real village, with dawn and dusk between.
- In the dark there is light: street lamps, windows, headlights of whatever somebody drives, and a torch for everybody on foot.
- By default a day in the village lasts as long as a real one and has the same time.
- An admin menu sets the season, the day, the time and how long a day lasts. This holds for everybody in the village and survives a restart.
- The place sign also shows the time.

## Capabilities

### New Capabilities

- `day-and-night`: the clock of the village, the light by day and by night, and the admin menu for both

### Modified Capabilities

- `village-map`: the season follows the clock of the village unless an admin chose one

## Impact

`calendar.ts`, the lights in `MapScene.ts`, the connection to the server, a new `frontend/src/admin/`, `Village.java`, a new controller and a database migration.
