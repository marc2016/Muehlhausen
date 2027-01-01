# Design

- `shop` in `world.json` says which shop it is: 1 the village shop, 2 the bakery. Everything that asks whether a house is a shop works for both.
- A lower building hides the right part of the house. So the front with its windows is as wide as twice the distance from the left edge to the door, and not as wide as the house.
- Both shops share the room, the goods and the prices. What was bought is counted in the saved game as before.
- People go to the shop that is nearest to their home.
