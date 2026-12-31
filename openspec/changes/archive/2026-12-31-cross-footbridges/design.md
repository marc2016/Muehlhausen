# Design

## Decisions

- **Rails are lines, not squares.** Obstacles are kept as whole square metres. A footbridge is two metres wide, so slanting rails took half of it. Their lines are now measured exactly, looked up by square, so that the many questions about obstacles stay cheap.
- **Three units of tolerance beside a footbridge.** The character is ten units wide and a footbridge sixteen, which leaves little room on a slanting one.
- **The wall moves back, the path stays.** The path comes from OpenStreetMap, the wall is an addition.
