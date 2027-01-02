# Design

## Context

The town is built by `tools/map/build_map.py` from the map data, with plans drawn by hand in `tools/map/source/town/`. Saved games name houses by their number, so no house may be added, dropped or reordered. Parked cars are vehicles of the game; many more of them cost frames on phones.

## Decisions

- **A module of its own that runs last.** `centre.py` with `source/town/centre.json` works on the finished map, as `mall.py` and `parks.py` do: it changes what covers the ground, the asphalt, the things and the barriers. The ground that places the houses stays untouched, so every house keeps its place and number.
- **Bays by rule, car parks by hand.** Every car park of the town is filled with rows of bays from north to south: a row, a lane, two rows back to back, a lane. A bay exists where it lies wholly on the car park, off the lanes of the data and clear of houses; rows shorter than three bays are dropped. Cars stand in a share of the bays, so that their number in the town stays about the same. Car parks that the data lack are polygons in the plan.
- **Green by hand.** Inside the old wall every lawn becomes paving, but for the gardens that the plan names after the aerial images. Garden furniture goes from the paved yards; trees stay.
- **Cobbles as a cover of the ground.** The lanes inside the wall lose their asphalt and get a cover `cobbles` in `land.png`, which the game draws like paving with a darker, rounder stone.

## Risks

- More cars: bounded by the share, checked by counting before and after.
- Streets must stay usable by car: the tests of the map check it.

## After the first look

The user asked for irregular paving, a pattern on it, some weeds and waste baskets. The painter draws all of the paving of the game with patches of herringbone and of small setts, chosen by a slow noise, and with weeds in joints where a second noise is high. The squares named in `centre.json` go into `world.plazas`, where the painter lays fields between bands. Weeds that grow and are pulled, and the emptying of the baskets, are tasks of another change; the baskets are plain `waste_basket` things, so that it finds each by its place.
