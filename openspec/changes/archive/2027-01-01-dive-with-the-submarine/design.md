# Design

## The world

`dive/world.ts` describes the caves as ellipses and thick lines. One function says how far a place is from the rock; the picture, the collisions and the placing of plants and finds all use it. Nothing is stored as a map, so the world costs no download. A test floods it from the start and checks that every find can be reached, those in the vault only with the key.

## The picture

`DiveScene` is a scene of its own beside `HouseScene`; the map sleeps meanwhile. `dive/picture.ts` draws the whole view on one canvas with a pixel for each unit, which Phaser only enlarges. That makes light simple: a layer of darkness gets holes where lamps, crystals and jellyfish shine. The rock is painted in squares ahead of the view, a few milliseconds per frame.

Secret chambers are painted twice, with and without them, and the second picture fades once the submarine is inside.

## Saved game

`dive` holds the numbers of the finds. Copies of two devices are united. The server stores the game as it is and needs no change. While diving, the player is sent as somebody who is inside, whom the others do not draw.
