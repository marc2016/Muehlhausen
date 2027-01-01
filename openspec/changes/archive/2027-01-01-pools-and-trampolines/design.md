# Design

- **The shape follows from the place.** `poolAt` picks shape and rim from the coordinates, so the map data stays as it is and all players see the same.
- **One function for the edge of a shape.** Rim, edge, far wall and water of a pool follow from the distance to its edge, so a new shape is one line in `BASINS`. No shape is larger than what `GameMap` blocks for a pool.
- **The net is thin colour, not single threads.** `outline` surrounds everything that is solid enough; single threads would each get a dark outline.
