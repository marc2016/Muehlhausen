# Design

## Drawing

Clothes, faces and haircuts keep their places in the code: `person` still draws the figure as large as before. Then `reduced` leaves out 12 of 62 rows and 6 of 36 columns of pixels, before the outline is drawn. Scaling would blur the pixels or lose half an eye, so the rows and columns are chosen by hand: none of them is the only one of a detail of the face, and the columns are the same on both sides.

Children have a list of rows of their own, because their bodies have already lost some.

## What is held

Devices and umbrellas are drawn at the old size too, and `shrunk` takes four of five pixels, counted from the feet, before the outline. So the hand still meets the handle. Places such as the tip of the rod are kept in units of the drawing, and `tipOf` converts them.

`TALL` and `SHORTER` say how high a figure is on the map. Whatever is placed above a head uses them.

## On wheels

The model of head and body is scaled, and the face is set pixel by pixel as before. Arms begin at the lower shoulder; legs still reach the pedals.
