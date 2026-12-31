# Design

- Each model is a kind of its own in `KINDS`. The field `living` says that one can go inside and where the door is.
- The inside is shown by `HouseScene`, as those of the houses, the shop and the cow barn. All models have the same plan; colours and what is over the driver differ.
- Whoever is inside counts as the driver, also when they came through the door. So no other player and no villager drives the motorhome away, and the others see that somebody is in it.
- The map sleeps meanwhile, as with the houses. Before that the position is sent once more without waiting, so that the others know it.
- Sleeping and cooking are done by `Camping`, which already knows dishes, food and rest. The hob belongs to the motorhome, so no camping stove is needed.
- Out through the door the player stands in front of it. If there is a wall, they get out where the driver of a car would.
- The motorhomes have places of their own on lawns, which a test checks on the real map. Villagers do not drive them, because long vehicles are what jams the traffic, and no tow truck takes them.
- Players do not meet inside, as in the houses.
