# Design

## Decisions

- **Plants follow from the place, not from stored data.** A hash of the position decides, so every player sees the same plants and `world.json` does not grow.
- **Nothing new blocks the way.** Plants can be walked through, and the trees stand where they stood; only their kind is new. Places of finds and saved games stay valid.
- **Plants are images that are used again,** a few pictures for all of them. From further away only shrubs are shown, because grass would be too fine to see.
- **Wind is drawn as bent pictures,** not by turning images, which would blur the pixels.
- **Insects are points in one drawing,** since they are only a few pixels large. Wild animals use the same base as the other animals.

## Risks / Trade-offs

- [Many images on slow phones] -> Only a quarter of the plants is moved in each frame, and none from further away.
- [Tall trees hide more] -> Large kinds do not stand in gardens; those get fruit trees, birches and maples.
