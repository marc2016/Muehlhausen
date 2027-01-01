# Design

## Context

The code asked for `season === 'winter'` nearly everywhere it meant "snow lies". The drawing functions take the season and nothing else.

## Decisions

- **A look of its own.** `SeasonName` gets the value `kahl`, winter without snow, so that `'winter'` goes on meaning snow, and the type checker points to every table that needs another entry. What belongs to the calendar, such as music, clothes, flowers, birds and the ice, asks `ofYear` or `wintry`. A separate flag would have had to go through more than a hundred functions.
- **Computed from the clock.** `snowAt` derives from the date whether snow lies, melts or is gone, like the snowfall. All players see the same without a message, and the days to come can be told for a forecast (`VillageClock.snowOf`).
- **The thaw is only on the ground.** `GameMap.thaw` lays patches of snow on grass and fields. Everything else already looks as without snow, so no third set of pictures is needed.
- **The admin's choice belongs to the time**, beside the season, because both say what the village looks like. Older games leave the field out, which means that snow comes and goes.

## Risks

- Whoever plays at four in the morning sees the village change at once, as at the change of a season.
