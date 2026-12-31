# Design

## Decisions

- **The heights stay as they are.** They come from EU-DEM and SRTM, one value for about 30 metres. The 1-metre model of the state of NRW would show ditches and embankments, too, but its server cannot be reached from the build environment.
- **Terraces instead of a tilted view.** A bank stands for every three metres of height, as before. Shading between the banks makes the levels readable without moving anything on the map.
- **Faces towards the south are the deepest,** because the player looks north, as at the houses.
- **Banks do not block.** The real slopes have at most 15 percent, so one can walk and drive over them.
- **The lookout stands beside a way,** at the highest such place near the hill, since the very top is a field.

## Risks / Trade-offs

- [The stone faces are an exaggeration] -> They show only on slopes and in parts, with grass between them.
