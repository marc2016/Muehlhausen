# Design

- Both are generators (`Steps` in `scout.ts`), as the search for ways is. The game goes on with them for 4 ms of each picture, or a quarter of it where pictures take longer, but at most 20 ms.
- Without the option `later` they are done at once, so that tests and others see no difference.
- The order of the homes stays as it is, because every game counts the horses in the same way. Horses that were put on another meadow before the animals are there are kept.
- Measured in turns in the test browser: 4.0 instead of 4.5 seconds from the tap to the village.
- The sweepers stay in the first step, because the gullies and the snow on the streets need their round. A map shared between game and helper would save no time in the game itself, because both build theirs side by side.
