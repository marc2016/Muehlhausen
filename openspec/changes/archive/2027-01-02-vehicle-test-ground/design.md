# Design

## Decisions

- **A scene of its own.** As with the submarine, the map sleeps while `TrackScene` runs. 85 more vehicles in the village would cost every player time in every frame, and somebody could drive them away.
- **The same parts as the village.** The test ground is a small `World` with a surface that is worked out, not loaded. `GameMap`, `Painter` and `Fleet` are the same classes, so vehicles drive, hitch and look exactly as in the village, also after the change of their looks in #626.
- **Filled from `KINDS`.** `lot.ts` sorts the kinds into rows. What no row names still gets a place: boats on the lake, trailers with the trailers, the rest under "Neu dabei". A test checks that each kind stands there exactly once and has room.
- **Everything is fresh.** The places are laid out anew on every visit, so nothing is ever missing. Nothing of it is saved.
- **Always a summer day.** Boats need open water. The rink and the slope stay, whatever the season.
- **Alone.** Others see the player standing at the hatch, as with the submarine. The server only knows the vehicles of the village.
- **The secret place** is a hatch below leaves at the edge of the woods at (470, 327). Nothing on the maps points to it; old tyre tracks that end at it do.
