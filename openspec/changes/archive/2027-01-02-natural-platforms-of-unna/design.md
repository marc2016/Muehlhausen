# Design

- A platform in `world.platforms` may carry a seventh value, `1` for an island. It is painted with an edge and a white line on both sides. `station_unna.json` says `"island": true` and gives the depth; nothing else changes for the other stations.
- The tunnel keeps its rule that whoever is between its walls is below. A platform therefore cannot lie over it: both still begin at its eastern wall, and the steps lie in the middle of their depth. Steps carry a fourth value, how far they fall to the south along the platform.
- `station_fence` is a new kind of barrier, green bars between two rails. It stops people like a railing and does not fill a whole square.
- The roofs stand in the middle of the platforms and begin east of the steps.
- `buffer_stop` is a thing at the end of a siding, turned along its track.
- The number of a platform comes from `stationLife.ts`: the one at the square is 1, the island is 2.
