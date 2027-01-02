# Proposal

Issue: #660
Version: minor

## Why

Chance decides today, fitting the hour, who leaves a house and what for. Nobody has a day of their own: the neighbour who goes to work at seven may walk a dog at eight and come home from work at nine. Marc asked whether the daily routines can get better, after he was offered that every person gets a plan with a job and habits.

## What Changes

- Every villager gets a plan for the day that follows from who they are: a job with fixed hours (commuting, early or late shift, work in the village with lunch at home, a desk at home, keeping the house, retired) or school.
- Around work and school the plan holds the rounds with the dog, shopping on the household's days of the week, walks, visits and playing. Much of it is the same on every day, so the player meets the same people at the same times.
- Who walks in the streets, who is at home and who is away follows from these plans. How many are out at most stays as it is.
- People say what they are on the way to, such as the early shift, the lunch break or the last round with the dog.
- Some of those who work in the village walk to a shop and stay there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `passers-by`: the daily routine comes from a plan of each villager instead of from chance.

## Impact

- **Code**: `frontend/src/map/` (`plans.ts` new, `life.ts`, `passers.ts`, `outings.ts`, `households.ts`)
- **Server**: none; the plans are computed from the number of the door and the date, nothing is stored
