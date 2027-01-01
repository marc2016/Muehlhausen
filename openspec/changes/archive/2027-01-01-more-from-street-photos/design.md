# Design

## Decisions

- **Lines, not pixels.** Pavements of asphalt and white lines are kept as lines in `world.json`, so they stay sharp at every zoom and need no new picture.
- **One kind of white line.** Bays, hatched areas, the circle and broken lines are all pieces with a width and a dash.
- **Side streets by rule.** Nearly every photographed side street has a broken line, so it comes from the roads instead of a list.
- **Real gardens before made-up ones.** Only random hedges, fences and walls within two metres of a photographed one give way. Paths and drives keep their gaps.
