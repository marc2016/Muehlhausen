# Show a changing to-do list

Issue: #238

## Why

Players do not see what they could do right now. The owner wants a to-do list below the button of the bag, with tasks that turn up, go away when they have solved themselves, and are replaced by others.

## What Changes

- A button below the one of the bag, and the key J, open a list of what there is to do in the village now. It says how many tasks are open.
- The list holds the errands of the villagers and new chores: clear snow in front of a door, work on a field, look for a rumoured treasure, collect the deposit bottles of the day, fire rockets on New Year's Eve.
- Chores change with the time. One that somebody has done, or that has solved itself, is struck through for two minutes and then disappears.
- Each task with a place has a button that starts the navigation to it.
- Other parts of the game put their tasks into the list through one interface: blocked drains (#236), jobs in vehicles, parcels.

## Capabilities

### New Capabilities

- `to-do-list`: what there is to do now, and how the player gets there

### Modified Capabilities

- `small-screens`: a button for the list below the one of the bag

## Impact

- New code in `frontend/src/todo/`; small changes in `play/`, `marks/`, `MapScene.ts` and `style.css`.
- No change to the server or the saved games.
