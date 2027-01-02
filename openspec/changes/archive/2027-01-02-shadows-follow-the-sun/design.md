# Design

## A layer of their own

The shadows were part of the pictures of the ground, which are the costliest ones the helper draws. They are now a third kind of piece, `shade`, beside `ground` and `standing`: one flat colour at half the resolution, a quarter of the memory of the ground. When the sun moves on, only these are drawn again. How clear they are is the transparency of the finished pieces, so dusk and clouds cost nothing. They are asked for only after the village is shown, so the start does not wait for them. Without sun, at night and under clouds, a faint short shade stays at the foot of everything.

Where shadows meet they get no darker, since each piece only notes what lies in the shade.

## Shapes

- Buildings: the outline on the ground and the ridge, moved as far as they are high.
- Everything else: the outline of its own picture, never a round patch. What looks about the same from all sides, such as trees, lamps, bins and people, lays its outline on the ground and turns it with the sun. What stands along the picture, such as a bench, moves each row by its height instead.
- People and animals: the same from the picture they show at the moment, so a shadow walks along and holds the same things. Those on narrow feet count as people, whatever they hold out.
- Vehicles: as before from their models, now in the direction of the sun. Their finished pictures are replaced one after the other.

## Steps

The direction goes in steps of 10 degrees and the length in steps of a tenth of the height, which is about every half an hour. With short days set by an admin they change at most every four seconds.

## Length

A real shadow at noon in December is almost four times as long as the house is high; the whole village would lie in the shade. So long shadows grow more slowly here, up to about 1.2 times the height, and none of a house is longer than 130 units.

## Not done

Shadows lie only on the ground, not on the walls and roofs of other houses. The light on walls and roofs themselves stays as it is drawn.
