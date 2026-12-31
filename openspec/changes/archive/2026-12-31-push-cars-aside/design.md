# Design

- `drive` asks its ground for room only where it would stop otherwise. `shove` then looks for places for all that is in the way, up to three vehicles in a row, and moves them only if there is room for each. What is hit at a corner turns.
- What hangs together, a tractor with its trailer or a tow truck with a car, moves as one.
- A message about a player's vehicle names up to eight vehicles that it has pushed in the last two seconds, with their places. Each message holds all of it, so a lost one does no harm. The server checks and passes it on.
- Cars of villagers are different in each game, so pushing them is not told.
- As with vehicles that somebody has left, who joins later sees them at their first place.
- The parcel van and the snow ploughs follow a timetable and are not pushed.
