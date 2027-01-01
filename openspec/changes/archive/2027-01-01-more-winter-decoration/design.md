# Design

## Places are worked out, not stored

`decorate()` finds the places from the map itself: lawns in front of houses, both sides of front doors, the fronts of shops and inns. Only the crib, the pyramid, the fire at the village shop and the arches have places chosen by hand. `world.json` is left alone, so a new build of the map needs no extra step.

The work takes about a fifth of a second on a computer and is done when the map first wears winter, so summer does not pay for it. It reads only what never changes during a game. The game and its helpers, and all players, therefore get the same result.

## One table says when

Each kind in `DECORATIONS` belongs to Christmas, to the winter, to the time after Epiphany or to snow. The map asks `inTime` both when it draws and when it checks whether something is in the way, so nobody runs into an igloo that has melted.

## What must stay free

Doors, streets, the places of feasts and parked vehicles. A vehicle that finds its place taken is left out without a word, so a test compares the vehicles of summer and winter.

## Lights

Small lights, such as those wound around trees, shine only from close by, like those of the windows. Large ones shine at every zoom. Fires and the pyramid change their picture like the Christmas tree does.
