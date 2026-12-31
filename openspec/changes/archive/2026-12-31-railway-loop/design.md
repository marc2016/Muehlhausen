# Design

- **Laid last.** `loop.py` lays the track on the finished map and takes out what stands in its way. It draws no lots, so nothing else moves.
- **One closed line.** `world.rails[2]` is the new track that is drawn; `world.loop` is the whole way round, with the share of the northern track. `Track` can be closed: places along it repeat after each round, and `seen` tells where a place lies as seen from a train.
- **The time alone decides.** The speed follows from the length of the loop and the stops, so that a round takes exactly one period. The start is set so that the train is on the shared part while the other trains are elsewhere; a test checks the distance.
- **Later branches.** To lead the line through Unna or Lünern, the corners in `loop.json` can be moved, or a further closed line can be added next to `loop`.
