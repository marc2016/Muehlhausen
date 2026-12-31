# Design

## Residents follow from the clock

As with the winter service, nothing is sent. Every door with a pavement in front has a cycle of 15 minutes that begins at a time of its own. Whether somebody comes out in a cycle, who, and with what follows from the number of the door and of the cycle and from the snow of the last 15 minutes. So all players see the same residents, and who arrives later sees what they have cleared before. Only doors near the view are worked out.

The way is a timetable: from the door to one end of the strip, along it with the shovel, back with the grit, and in again. A strip reaches up to 5.5 metres to each side, but not further than halfway to the next door.

## One picture for everything that is cleared

Lanes of the player, strips of the residents and grit are all strokes: a rounded box with how far the snow has covered it again. `SlabsView` draws them together into one picture for each square of the ground, so that no edges show where they overlap. It uses the colours and the pattern of the ground in the other seasons. A square is only drawn again when its strokes have changed, and one in each frame.

Strips of the residents snow over like the streets, at the latest after 20 minutes. What players clear stays two hours, as before.

## The shovel works like the saw

It runs while its button is held. Every 14 units a mark is made in front of the player, who walks more slowly meanwhile, so that the server takes all of them. Its number says whether the lane runs across or up the picture. The round place that the ordinary shovel clears stays as it is.

## Heaps

Heaps are not marks. Every second place of a lane has one at its side, unless that place is cleared too. A snowman hides the heaps around it: those were used.

## Pay

Gritting counts as a job, so the Taler follow from the saved game as for the other jobs. A home pays when the third place in front of it is gritted; the marks stay for two hours, and until then it does not pay again.
