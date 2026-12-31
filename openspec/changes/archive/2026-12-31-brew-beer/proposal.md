# Proposal

Issue: #273

## Why

The owner wants players to brew beer. From picture proposals they chose both places: a kettle over the campfire and a brewery in a barn.

## What Changes

- The timbered barn near the spring at the Mühlbach becomes a brewery that can be entered. Players who are in it at the same time see each other.
- Whoever has bought a kettle can also brew at their own burning campfire, in a smaller amount.
- Ingredients: grain from ripe fields in summer, hops from poles beside the brewery in summer and autumn, water from the springs of the village. The village shop sells all of them all year.
- Brewing is done by hand: keep the heat in the green part, then add the hops at the right moment. The better it goes, the more beer there is.
- The beer ferments in a cask for three hours, also while nobody plays.
- Beer can be drunk, put down for others to take, and sold in the village shop. There are lager, wheat beer, dark beer and a malt beer without alcohol.

### Assumptions (not yet confirmed by the owner)

- Three hours of fermentation, the prices and the amounts.
- After a beer with alcohol, nobody drives for five minutes; riding along stays possible.
- Grain in the fields gives barley and wheat at once, because the map knows only one kind of ripe corn.

## Capabilities

### New Capabilities

- `brewing`: ingredients, brewing, fermenting, and what is done with the beer.

### Modified Capabilities

- `village-shop`: sells what is needed for brewing and buys beer.
- `camping`: a cask at the camp and a kettle over the fire.
- `multiplayer`: players see each other in the brewery.
- `vehicles`: no driving after a beer.

## Impact

- **Map**: `tools/map/build_map.py` marks the barn and adds hop poles; `world.json` is rebuilt.
- **Code**: new `frontend/src/brew/` and `map/brewery.ts`; `HouseScene.ts`, `MapScene.ts`, the shop, `camp/`, `marks/`, and optional fields in the saved game.
- **Server**: two kinds of marks, and optional fields for a cask at a camp and a place inside a house.
