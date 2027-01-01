# Proposal

Issue: #397

## Why

The villagers now have a daily routine and go in at their doors, but behind the doors nobody is at home. The owner wants to meet residents in the houses, above all in the evening, and every villager to really have a house.

## What Changes

- Every front door has a household that is always the same: one or two adults, often children, sometimes a dog. All of them are invented.
- Whoever walks through the village belongs to one of these households and goes home to it.
- Whoever is neither outside nor at work or school is inside when the player comes in. In the evening nearly everybody is, at night they sleep in their beds.
- Residents walk through the rooms, cook, sit at the table or on the sofa and greet the player. Their dog can be petted.
- Children have beds of their own.

### Assumptions (not yet confirmed by the owner)

- Adults sleep from eleven to half past five, children from half past eight to half past six. Nobody sleeps while New Year is celebrated.
- Six out of ten adults are away during working hours.
- Half of the households have a dog.
- Residents do not mind a visitor, not even at night.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `house-interiors`: residents are at home.
- `passers-by`: every passer-by from a house lives there.

## Impact

- **Code**: new `households.ts` and `occupants.ts` in `frontend/src/map/`; `life.ts`, `passers.ts`, `routine.ts`, `leash.ts`, `residents.ts`, `interior.ts`, `furniture.ts`, `HouseScene.ts` and `MapScene.ts`. The server stays as it is.
