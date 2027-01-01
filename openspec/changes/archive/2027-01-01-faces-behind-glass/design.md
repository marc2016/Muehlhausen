# Design

## Context

Vehicles are shapes of small cubes, and the driver was painted onto the cubes of the windows. A window of a car is ten pixels high, too low for a head made of cubes in the right place behind it.

## Decisions

- **The painted cells stay and say where the seat is.** `seatsOf` in `windows.ts` works out the seats from them, so no vehicle needs measures of its own, and new ones get the figure as well.
- **The window is chosen for each direction.** `windowOf` takes the windscreen, the side window at the seat or the rear window, whichever shows most; the windscreen counts more, because of the face. The figure is put in the middle of it and cut off at its frame. A head at its true place would be hidden by the roof.
- **The figure is the one on bicycles**, with the same flat colours and the same face.
- **Rejected**: a head that looks out of the roof, and a sign with the face above the vehicle. Marc chose the figure behind the glass.

## Risks

- Where no window points to the viewer, as in a lorry or a bus that drives up the screen, nobody is seen.
- The figures are drawn once the picture of the vehicle is done, in the same frame. That takes a few small loops over the picture.
