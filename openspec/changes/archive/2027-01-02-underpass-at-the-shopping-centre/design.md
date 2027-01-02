# Design

A tunnel is an entry of `world.underpasses` that lies in a span of `world.railBridges`; the bridge then draws the lid of the tunnel instead of a deck. The span at x -2486 to -2477 exists, so the new tunnel only takes its box. With `through` it has no wall in the north: its side walls run the whole length, the floor begins at the northern edge, and one counts as below from a little north of it. The station's tunnel stays the first entry, as the life of the station reads it by its place in the list.

Bridges are pictures that the game shows as one comes near, so pictures of whole squares lack them. `GameMap.decks` builds the same pictures without remembering which were shown, and `standing` adds them to a picture that stands still, which only the map from above and other pictures from afar ask for.

Invented: how the tunnel looks inside. Its place and width are those of the bridge from the map data.
