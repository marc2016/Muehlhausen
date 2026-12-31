# Proposal

Issue: #119

## Why

The passers-by wear the same clothes all year, also in the rain. The owner wants clothes that fit the season, and umbrellas.

## What Changes

- Passers-by wear other clothes in each season; skin and hair stay, so everybody can be recognised.
- In the rain many open an umbrella, of six kinds, and some wear a raincoat and rubber boots.
- In a thunderstorm people hurry, fewer are outside, and the wind turns some umbrellas inside out.

The owner saw pictures of this and chose to have all of it built.

### Assumptions (not yet confirmed by the owner)

- The figures of players keep the clothes that the players chose, whatever the weather.
- Players cannot carry an umbrella themselves yet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `passers-by`: clothes for the season and the weather.

## Impact

- **Frontend**: new `map/wardrobe.ts` and `map/umbrella.ts`; more clothes in `map/art.ts`; `map/passers.ts`, `map/life.ts` and `MapScene.ts`. The server stays as it is.
