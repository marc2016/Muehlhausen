# Design

## Context

Houses are generated from the number of their building, and passers-by were drawn at random from a list of looks. Nothing linked a person to a house.

## Decisions

- **Households are computed, not stored.** `householdOf(door)` derives the residents from the number of the door, so that they are the same in every game without any data. The resident who clears the snow is the first adult of the household, as before.
- **Presence follows from the time.** `isAway` decides from the villager, the date and the hour; passers-by on the streets count as out. Whoever was just seen to come home is at home, whatever the draw says.
- **The company is fixed on entering.** `Life.company` says who is there when the player goes in. Inside, `Occupants` moves them between places at the furniture; ways are searched on a grid of the room, which is small enough for that.
- **Each player sees their own residents**, like the passers-by. Synchronising them would need the server.
- **Flats and houses without a door at a street** get a household from the number of the building, too, but none of its members walks outside.

## Risks

- A player may be in the way of a resident in a doorway: residents stop, and push the player aside gently rather than get stuck.
