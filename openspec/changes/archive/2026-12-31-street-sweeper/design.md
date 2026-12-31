# Design

## What is blocked follows from the time

As with the trains and the winter service, every game works out the same from the clock. Every three minutes another gully gets blocked, chosen by the number of that slot, which is also its id. It is free again once a sweeper has passed it on its round, so there are about five at a time in the whole village and nothing is sent. Gullies that the round does not reach, or beside which a vehicle is parked at first, are left out.

## The sweepers share the round of the winter service

`Service` takes a crew: what they look like, how many there are and when they start. The sweepers drive in the middle between two ploughs on the same round, so they never meet on a lane and keep to the timetable at the level crossing. On wide streets they keep closer to the kerb than the ploughs.

## Freeing a gully

The brushes have to be on it for 0.9 seconds in all, which takes slow driving; whoever is too fast is told so. What the player has freed is kept with the ids of the latest 40, so that it stays free after loading and counts once when two devices are put together. What other players free is seen to be free as well, but only they are paid.

`Gullies.next()` describes the nearest blocked gully as a job. Accepting jobs, being led there and the to-do list are parts of their own that use it.

## Round covers

A cover is less than two pixels wide in the aerial images (40 cm a pixel) and cannot be told from a stain. So the covers lie at junctions, at the ends of streets and about every 45 metres.
