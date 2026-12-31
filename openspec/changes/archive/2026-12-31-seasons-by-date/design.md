# Design

## Context

`GameMap` draws any of four seasons. "According to the time" is read as the real date, not as a faster calendar of the game.

## Decisions

- The seasons are those of the weather service, because whole months match what people expect of the look.
- The clock is the one of `Europe/Berlin`, so that everybody in an online game sees the same village.
- The browser's clock is good enough while the server keeps no state of the world; `createClock` is the one place to change later.

## Risks / Trade-offs

- [In winter there is always snow, unlike in the real village] → It shows the season at a glance; weather is a matter of its own.
