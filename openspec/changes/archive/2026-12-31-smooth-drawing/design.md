# Design

## Context

Everything in the village is drawn by code at run time. Drawing one piece of ground takes 20 to 50 ms on a fast computer and longer on a phone.

## Decisions

- **A worker with a map of its own draws the pieces.** The map's code is shared, and only the finished pixels come back. A second worker helps while a wide view fills up and leaves afterwards, since each needs the memory of a map.
- **The worker draws on `PixelCanvas`, not on `OffscreenCanvas`.** In Chromium every reading of pixels from an `OffscreenCanvas` waited for the main thread. The art only needs whole pixels, so a small canvas in plain JavaScript is enough and faster.
- **Without workers the game draws the pieces itself**, one per frame.
- **Pieces of wide views are larger** (256 units at a quarter, 512 at an eighth of the pixels) and come in two layers, ground and what stands on it. Someone who moves behind a house is hidden by a copy of just that part of the house.
- **Shared textures** of 1024 x 1024 pixels are divided into slots by size. A picture that nobody shows keeps its slot for a while, so the steps of a walk are sent only once. Pictures that change, such as fields and the snow on streets, keep textures of their own.
- **The filter of a texture is changed directly**, because Phaser's `setFilter` sends all pixels again and would empty the shared textures.

- **Felled trees** are told to the workers, and only the pieces that show such a tree are drawn again.

## Risks

- Measured with software rendering in Chromium, not on a real phone.
- A very slow worker can leave a piece missing for a moment while driving; the piece that was there before or the simple picture of the map shows through.
