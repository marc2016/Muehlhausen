# Design

## Decisions

- **The pieces take the places of the old buildings.** Saved games name a house by its number. So each of the fourteen entries gets a new place and look, and none is added or removed.
- **The market is applied last.** Like the shopping centre, `market.build` and `market.pave` change the finished map, so nothing else moves.
- **The hall is one picture.** The roof with its cars, lanes and upper storey belongs to the picture of the hall, which is 40 metres deep. So it needs no second level to walk or drive on.
- **The room is a shop.** `Market` extends `Shop`, so walking, shelves and buying need no new code. Counters give food straight into the hand, as elsewhere.
- **Nothing is copied.** Photos on public pages were only looked at. Name, sign and front are our own.
