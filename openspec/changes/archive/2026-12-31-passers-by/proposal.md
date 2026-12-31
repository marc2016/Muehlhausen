# Proposal

Issue: #14

## Why

The streets of the village are empty. People who are not players should walk through it, so that it feels alive.

## What Changes

- Passers-by walk along the streets, on the pavement where there is one.
- They greet the player who comes near.

### Assumptions (not yet confirmed by the owner)

- They are invented characters without names and do not resemble residents.
- They greet, but there are no conversations or tasks; that belongs to the game mechanics (#5).
- Every player sees their own passers-by until there is a common world (#4).

## Capabilities

### New Capabilities

- `passers-by`: where people who are not players walk and how they behave towards the player.

### Modified Capabilities

None.

## Impact

- **Code**: one new file in `frontend/src/map/`, used by `Life` from the change `animals`. The files of the map do not change.
