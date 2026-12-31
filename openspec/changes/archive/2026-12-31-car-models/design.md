# Design

- `build` in `body.ts` makes a car from a few measures (`Shape`). What only one model has, such as the ladder of the van, is a function of its own.
- Each model is a kind of its own in `KINDS`, because size, speed and sound belong to the kind.
- `MODELS` in `parked.ts` is a list in which common models are named more than once. The place of a car decides on its model, so that all players see the same.
- Where a model has no room the small car is tried, so no place stays empty.
- A tow truck puts a car down further away the longer it is; for the small car nothing changes.
- In the traffic a car that waits to swing out now tells for whom it waits (`meets`). If both wait for each other, the one with nothing in its way goes. Long cars wait further off, and one that is already too near to swing out later goes at once.
