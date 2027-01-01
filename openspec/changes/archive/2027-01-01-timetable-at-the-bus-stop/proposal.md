# Read the timetable at a bus stop

Issue: #598
Version: minor

## Why

The sign of a bus stop shows a plan, but nobody can read it. The owner wants to have a look at it and see when the next bus comes.

## What Changes

- On foot at the sign of a bus stop there is a button "Fahrplan". It shows the plan of that stop large, like a poster.
- At the top is the next bus with its line, where it goes and about when it comes, followed by the buses after it.
- Below, each line that stops there is drawn with the place of the player, and lists its next stops with the minutes from here.
- The times follow the buses while the plan is open.
- The estimate of when a bus comes is corrected, also for the apps on the phone: buses came about a sixth earlier than it said.
- A bus no longer says that it goes to the stop where it stands.

## Capabilities

### Modified Capabilities

- `buses`: the plan at a stop

## Impact

- New `frontend/src/timetable/board.ts`; `timetable/panel.ts`, `vehicles/buses.ts`, `MapScene.ts`, `map/action-icons.ts`, `style.css`
