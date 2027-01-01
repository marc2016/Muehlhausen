# Design

- All of it is data in `tools/map/source/west/village.json`, in the metres of the whole map. `furnish_uelzen` adds it after everything else in the western part, so Mühlhausen does not change.
- Cows only stand on meadow, so the pasture is painted as one.
- The pieces of the playground and the masts are things of the yards (`YARD`), drawn in the background like all others.
- The cables reach over several parts of the map. Each span is one drawing above everything on the ground, made once and hidden while it is out of view.
- Solar roofs are kept by the id of the building in `aerial_by_eye.json`, as in Mühlhausen.
