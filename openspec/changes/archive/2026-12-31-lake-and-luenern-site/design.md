# Design

## The village keeps its random numbers

Trees, gardens and the looks of houses hang on fixed sequences of random numbers and on the order of the buildings. The east therefore has a sequence of its own, its buildings come after those of the village, and the squares around the lake still use up the numbers that the field took there. A comparison with the map before shows differences only along the Heerener Straße and at the old eastern edge, where streets now go on.

## Drawn by hand

`source/east.json` holds the lake, its paths, the slipway, the jetties and the building site in metres. `with_east` mixes them into the data from OpenStreetMap while they are loaded, so that all later steps, such as roads, fences and plants, treat them like the rest. Streets, houses and fields inside the building site are taken out.

`world.json` gets three new fields: `lakes` (a frame around each lake; all water in it belongs to the lake), `jetties` and `slipways` (x, y, width, height). Jetties count as paths and slipways as asphalt, so people and trailers can use them. They are drawn separately because the frayed edges of paths would look wrong on planks.

## Ice

`GameMap.ice(x, y)` says whether a place is ice: water of a lake in winter. There `blocked` lets people pass. Vehicles ask for the ice themselves and stay off it, except ice skates, which work only there. They are a third vehicle for the bag, added at the end of `POCKETS`, so that messages between players keep their meaning.
