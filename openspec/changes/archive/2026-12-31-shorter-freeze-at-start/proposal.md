# Proposal

Issue: #315

## Why

When the map opens, the page stood still for more than two seconds in one piece. Profiled in the test browser (no graphics chip), the longest stretch without a picture was 2.7 s. Three things made up most of it:

- Laying the beds of the gardens, 850 ms. Nearly all of it was the question "is this place on the railway?", which measured every piece of every track for each of thousands of places. Since the ring line there are many more pieces.
- The pictures of the map (ground, edges, paths, heights), 730 ms: they were sent to the graphics chip as textures, only to be read back as numbers and thrown away.
- Placing the families of deer, 250 ms.

## What Changes

- `GameMap.onRails` answers for a single place from squares into which the tracks are sorted once. It gives the same answers as `railsNear`, which a test compares on the real map.
- A helper beside the game (a worker) fetches the pictures of the map and unpacks them into numbers while the title is shown. They are no longer made into textures. Without the helper, in an old browser or if it fails, the game unpacks them itself as before.
- Looking for places for deer makes no lists for every eighth metre of the map.

Measured the same way afterwards: the longest stretch is 1.55 s, made of two pictures (building the map 0.87 s, the first picture 0.57 s) instead of one.

### Left out

- Building the inhabitants, the post, the winter service and the overview of the map still takes 0.9 s in one piece. Spreading this over several pictures means taking `MapScene.create` apart, which is a change of its own.
- Working these out when the map is built by `tools/build_map.py` would make the map's file larger and tie the tool to the game's code.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map-view`: the pictures of the map are unpacked beside the game.

## Impact

- **Code**: `frontend/src/map/files.ts`, new `frontend/src/map/files.worker.ts`, `MapScene.ts`, `map/map.ts`, `map/garden.ts`, `marks/soft.ts`, `map/animals.ts`.
- **Memory**: the textures of the map's pictures (about 200 MB for a moment on the graphics chip) are no longer made.
