# Design

## Context

`land.png`, `edges.png` and `world.json` hold the ground, the distance to water and roads for every square metre, and the buildings. The game already has them in memory. The displays are HTML above the Phaser canvas. Five open pull requests change the same displays: errands and the bag use the top right, the button for cars the bottom right.

## Goals / Non-Goals

**Goals:** readable at a glance; no further download; no conflict with the open pull requests.

**Non-Goals:** other players, goals of errands and cars on the mini map, because these are not merged yet; a large map of the village.

## Decisions

### Made from the map data, not from its pictures

The whole village is drawn once with one pixel for two metres, straight from the data. Shrinking the real pictures would need every piece of ground, about 17 ms each for more than 8000 pieces, and grey roofs on grey asphalt would be hard to read. Streets are therefore light and all roofs red, as on a printed map. Ground and paths take the colours of the season, and the picture is drawn again when the season changes.

### On the left, below the place

Top right and bottom right are taken by open pull requests, bottom left by the help. The displays on the left are laid out in a column instead of at fixed positions, because the place gets more lines with other pull requests.

### Its own canvas in the HTML displays

Like the other displays, it keeps its size whatever the zoom of the game is. It is copied from the finished picture only when the player has moved by a pixel. It lets touches through, as the other displays do.

## Risks / Trade-offs

- [The narrowest paths are about as wide as one pixel] → Paths between houses are left out; roads and dirt roads are drawn slightly wider than they are.
- [The mini map covers part of the village on small phones] → It is smaller there.
