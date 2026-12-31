# Design

## Decisions

- **The pictures of the game are used again.** Houses, trees, people and animals are drawn by the same functions as on the map, so the title looks like the game and follows its seasons. Only the clouds, the hills and the wheel of the mill are new.
- **The houses are invented.** They have the styles of the village but copy no real one.
- **Two cameras.** The village has a pixel size of its own, because the logo is made for larger pixels than the houses. Both sizes are whole numbers of pixels of the screen, so nothing is blurred.
- **Tints instead of one dark layer.** The sky has its own colours at night, so everything else is tinted with the light, and lit windows are drawn on top.
- **The clock is that of the device in the time zone of the village.** The server tells its time only to players in the game, so a season that an admin chose does not show on the title.
- **No map is loaded.** The title must not wait for the data of the village.

## Risks / Trade-offs

- [Drawing the houses delays the title] -> Only as many are drawn as the screen has room for, and each picture is shared.
