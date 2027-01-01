# Design

## Decisions

- **Places are computed, not stored.** Which lamps carry a poster follows from their position, so it is the same for all players without new map data. Two posters are at least 45 m apart.
- **No poster over a street.** A lamp only comes into question if the board, wherever it hangs, has no street behind it. That is the rule the signs follow, too.
- **The same motif hangs far apart.** Each place gets the poster of the season whose nearest copy is furthest away.
- **Christmas comes first.** While the lamps wear their star, the poster hangs lower, behind the star and in front of the garland.
- **The poster is a part of the picture of the lamp**, so it costs no drawing time per frame and works in every zoom.
