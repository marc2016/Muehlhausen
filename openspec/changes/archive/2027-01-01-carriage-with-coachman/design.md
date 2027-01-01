# Design

- **A net of its own.** The tracks are not added to the net of all streets, because cars and people on foot would take them too. `country()` builds a second `Roads` from streets and `fieldWays`, when somebody first gets into a carriage (about 0.1 s). `Traffic.lead` and `Traffic.place` take the net as an argument.
- **Main road and town.** A stretch whose ends are both on a line of `mainRoads` is left out, so crossings remain. A stretch with two large halls near it belongs to the town; small ones stand on farms.
- **From a yard or a meadow.** Carriages do not stand on a street. The way to the nearest one is looked for on a grid of one metre, at most 60 m far, around all that stands there. On this part the driver does not look for obstacles again, because the long vehicle would otherwise stop at each bend.
- **The coachman** is a model of its own (`coached`), chosen when a villager drives. Other players see the player on the box, as with taxis.
