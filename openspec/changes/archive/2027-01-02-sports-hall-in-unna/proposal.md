# Proposal

Issue: #638
Version: minor

## Why

The large building beside the school in Unna is a sports hall with three courts (point 38 of the owner on the map), but it looks like a warehouse with rolling gates.

## What Changes

- The building gets the look of a sports hall: a flat light roof with skylights as in the aerial image, a band of glass high up, the shapes of players and the word SPORTHALLE, and glass doors below a canopy. Its two annexes match it.
- The ground in front of it is paved, with a bench and bicycle stands.
- One can go in. Inside there are the lines of three sports on the floor, baskets, goals, wall bars, a vaulting box, mats and balls. During training hours a trainer and players are there.
- It is among the places on the map.

### Assumptions (not confirmed by the owner)

- Front, colours and everything inside are invented; only the plan and the roof follow the data.
- The door is always open; only the lights and the people follow training hours.
- There is nothing to play inside yet.

## Capabilities

### New Capabilities

- `town-sports-hall`: the sports hall in Unna, from outside and inside.

### Modified Capabilities

None.

## Impact

- **Map**: `looks` and `paving` in `tools/map/source/town/town.json`. No building is added or removed, so all keep their number.
- **Frontend**: `frontend/src/map/gym.ts`.
- **Backend**: none.
