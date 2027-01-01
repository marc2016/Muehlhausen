# A pub with a bowling alley

Issue: #428

## Why

Marc asked for a pub in the village, chose the timbered barn at Mühlhausener Dorfstraße for it and wants the bowling alley in its cellar.

## What Changes

- The barn becomes a pub, with signs, tables in front and a place on the map.
- Inside there are a bar with a landlord, a fireplace, a jukebox, a dartboard, table football and tables with guests.
- At the bar the player buys beer, malt beer, pretzels, chips and schnitzel.
- Stairs lead to a cellar with two lanes, on which one can play ninepins.
- Child figures may drink malt beer, also outside the pub.

## Assumptions

Not confirmed by Marc:

- The pub is always open and is simply called "Kneipe".
- Prices: beer 3, pretzel 1, chips 2, schnitzel 4 Taler.
- Five throws in a game, each at all nine pins; results are not saved.
- Dartboard, jukebox and table football are there to look at.
- Other players see that somebody stands at a lane, but not the ball and the pins.

## Impact

- Spec: `pub`
- Code: `frontend/src/pub/`, `frontend/src/map/pub.ts`, `pubArt.ts`, `HouseScene.ts`, `MapScene.ts`, `play/`, `tools/map/build_map.py`
