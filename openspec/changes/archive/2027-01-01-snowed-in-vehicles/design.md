# Design

## Decisions

- **The snow follows from the clock.** As for the streets, the depth is the sum of the snowfall, which only depends on the time, so nothing is sent or saved. It uses `snowOf` and `weatherOf` of the village clock.
- **Movement is the only trigger.** Whatever moves a vehicle, be it a player, a villager, a tow truck or a push, takes snow off it according to the distance. No case has to be told apart.
- **Somebody who joins later sees the cars that others have moved without snow at first.** When exactly those were parked is not known, and the difference is only to be seen.
- **Four amounts are drawn, not every depth.** Each needs new pictures, which are kept like all others and drawn within the same budget per frame.
- **The snow is added while a picture is drawn**, on the highest cell of each column of the shape. So every vehicle gets it, also new ones, and no shape has to be computed again. Slopes are a little darker, so that roof and bonnet can be told apart.
- **No snow stays on people** who sit in an open vehicle.
