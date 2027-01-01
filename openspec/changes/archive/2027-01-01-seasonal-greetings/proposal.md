# Proposal

Issue: #426

## Why

The villagers greet with much the same words all year. The owner wants greetings that suit the time of day and the season.

## What Changes

- What people say when the player comes close suits the time of day: morning, noon, afternoon, evening and night, the weekend and the end of work.
- Some of them talk about the season, as far as the light, the temperature and the weather fit.
- Around special days they say what fits: New Year, carnival, Easter, 1 May, Whitsun, Halloween, St Martin, Advent, St Nicholas, Christmas and the days up to New Year's Eve.
- This holds for passers-by, for residents at home, for those who clear the pavement and for the post. Children have words of their own.

### Assumptions (not yet confirmed by the owner)

- The request is about what the villagers say, not about a message when the game starts.
- Special days and the wording were chosen by Claude.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `passers-by`: greetings suit the time of day, the season and special days.
- `house-interiors`: residents at home greet in the same way.

## Impact

- **Code**: new `greetings.ts` in `frontend/src/map/`; `passers.ts`, `occupants.ts`, `post.ts`, `residents.ts`, `households.ts`, `life.ts` and `MapScene.ts` use it. The server stays as it is.
