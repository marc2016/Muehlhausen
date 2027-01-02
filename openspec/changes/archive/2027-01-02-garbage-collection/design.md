# Design

## All follows from the clock

As with the post and the winter service, every game works out from the clock where a truck is and which bin is out, so nothing is sent. Four trucks share one timetable, a quarter of it apart. One round takes about 250 minutes, so each bin is emptied about every 63 minutes.

## The truck is a delivery

`Truck` is a `Delivery` as the van of the post, on the round of the winter service instead of a route of its own. Borrowing, waiting for somebody in the way and handing back come with it. Since several drive in the same streets, `passes` now lets the later of two that hold each other up squeeze past, whatever they are.

## Bins

The nearest group of bins on the map within reach of a house gives its first bin; the picture of the group is then shown without that one. Other houses get a place at the wall that is free and not in front of a door. 1178 of 1182 houses have one, and 1090 are emptied; the others are too far from a street with the round or have no free place at the kerb. Nothing is added to `world.json`.

## Residents

Somebody is only sent out for a bin in view, and at most one way is looked for at a time. Without a way, or out of view, the bin changes its place while nobody looks.

## Left out

The map seen from far away is painted in a worker that always shows the bins at the house. At that zoom a bin is about a pixel.

## Making room in the time budget

The speed check was already close to its limits on `main`. Winter decorations now look up doors and buildings by strips of the map, which makes creating the map in winter about a third faster with the same result, and the cocoa hut is no longer searched for in every frame. The model of a truck far away is prepared with less time in each frame. Errands such as the runaway dog keep their pictures instead of drawing them again in every frame.
