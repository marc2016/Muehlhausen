# Proposal

Issue: #356
Version: minor

## Why

Players can ride the trains, but at the three small stations nobody else does: the platforms are empty and no villager gets in or out. Marc asked for all open points to be built, this one among them. Unna already has travellers of its own (#659).

## What Changes

- Some of those who work elsewhere go there by train. They walk from their door to the nearest station, wait on the platform, get in, and come home by train after work.
- Some villagers who have the time go to the shops in the town for a few hours and come back with a bag.
- Guests wait on the platforms and get out of the trains as well, so that they are not empty outside the rush hours. At night nobody waits.

## Capabilities

### New Capabilities

- `village-stations`: who waits, gets in and gets out at the stations of the villages.

### Modified Capabilities

- `passers-by`: the plans of the villagers hold journeys by train.

## Impact

- **Code**: `frontend/src/map/` (`platforms.ts` new, `life.ts`, `passers.ts`, `outings.ts`, `plans.ts`), `MapScene.ts`
- **Server**: none
