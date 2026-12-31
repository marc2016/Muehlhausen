# Seasons by date

Issue: #18

## Why

The village always shows summer, although the map code can draw all four seasons.

## What Changes

- The season follows the real date in Germany; each begins with a month: March, June, September and December.
- The season changes while someone plays, without a reload.
- `?datum=2027-04-10` in the address starts the game at another date, for trying it out.

## Capabilities

### Modified Capabilities

- `village-map`: the look of the village depends on the date

## Impact

The drawing code in `frontend/src/map/`, `MapScene.ts`, and the preview of the map.
