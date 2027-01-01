# Design

## Context

Fires, cats, lost dogs and broken things exist as jobs (`frontend/src/jobs/`), each made for the player who takes it on. Called vehicles drive along the streets with `Visit`.

## Decisions

- **What happens in the village is a job that nobody has taken on.** It is drawn and heard like one. The same object can be done by the player or by those who were called, so nothing is built twice.
- **Somebody else takes the place of the player.** The jobs get a `man` that is the player until the crew works, and then whoever got out of the vehicle. They press the same buttons, one after the other.
- **One place for each service**, between 120 and 600 metres away when it happens. After a quarter of an hour, or far away, another one takes its place where nobody sees it.
- **The way from the vehicle** is looked for on a small grid around it, because the search of the navigation goes over the whole map.
- **Reports are counted as jobs** under the name `report`, so that saving and merging stay as they are.

## Risks

- Other players do not see these places nor the vehicles, as with called vehicles so far.
- Lamps and pipes that the craftspeople of the timetable repair anyway cannot be reported.
