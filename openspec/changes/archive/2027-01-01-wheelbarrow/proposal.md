# Proposal

Issue: #406

## Why

On foot a player carries everything in the bag, and nothing in the village can be moved by hand. Marc wants a wheelbarrow and, after seeing pictures, chose all ideas with all three models.

## What Changes

- Wheelbarrows of sheet metal, plastic and wood stand in the village and are pushed on foot.
- Things from the bag go into one; what lies in it is seen by everybody.
- A load is tipped out as a heap that stays for a day and that anybody can pick up.
- Heaps of leaves lie in gardens in autumn. Whoever takes them away from the houses gets some Taler.
- On the dairy farm dung goes to the dung heap and straw to the cowshed, also for some Taler.
- Snow can be loaded, and its heaps are good for a snowman.
- Another player can sit in an empty wheelbarrow.

### Assumptions (not yet confirmed by the owner)

- 3 Taler for each heap of leaves and for each load of dung or straw.
- A player has one loaded wheelbarrow at a time. Loose material is not kept in the saved game, things from the bag are.
- No shovel has to be in hand to load snow.

## Capabilities

### New Capabilities

- `wheelbarrows`: pushing, loading, tipping out and what can be done with them.

### Modified Capabilities

- `village-marks`: heaps and raked places.

## Impact

- **Code**: `vehicles/barrow.ts`, `vehicles/barrows.ts`, `vehicles/fleet.ts`, `play/freight.ts`, `marks/`, `MapScene.ts`.
- **Messages**: a player can have things in three carriers instead of two; two more kinds of marks in `Marks.java`.
- **Map**: the two wheelbarrows that were decoration are real ones now.
