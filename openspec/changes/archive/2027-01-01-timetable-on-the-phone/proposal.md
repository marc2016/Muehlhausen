# Show the timetables of trains and buses on the phone

Issue: #502
Version: minor

## Why

The owner wants an overview of the trains and buses on the phone in the game: a simple diagram of the lines that shows where players can get on.

## What Changes

- A new app "Fahrplan" (key Y) draws the lines of the trains as a diagram, with every station, the trains on their way and the next departures.
- For the buses it shows each direction with its stops in order and about when the next bus comes.
- A button beside each station and stop leads the player there.
- Lines, stops and times come from the timetable and the map, so the app follows when they change.

## Capabilities

### Modified Capabilities

- `phone`: an app shows the timetables

## Impact

- New `frontend/src/timetable/`; reading methods `lines` in `map/trains.ts` and `vehicles/buses.ts`; `MapScene.ts`, `style.css`, `icons.css`
