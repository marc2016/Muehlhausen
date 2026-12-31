# Design

- `Obstacles` may offer `around`, the same obstacles for one part of the map. The fleet leaves out the vehicles that are further away than a search looks; whoever meets one of those later looks for a new way.
- All passers-by share a count of searches per frame. Whoever has no turn waits a frame, which nobody sees. If there is no way, the nearer goal and the middle of the street are tried in the next frames.
- A new passer-by is first checked for being out of view and only then for being behind a fence, since the latter takes a search. Before, this was repeated in every frame.
- The limits of the browser test stay as they are.
