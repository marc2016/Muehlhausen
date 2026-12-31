# Design

## Prints are pressed into sheets

The map is covered by sheets of 128 units, made where somebody first steps. A sheet holds one byte per pixel of the art: how deep the snow is pressed there. Ageing lowers that number for all pixels of a sheet at once, and only when the sheet is drawn or pressed again, so that sheets out of view cost nothing. At most 120 sheets are kept (about 10 MB); the oldest go first.

Two trails that cross need no order and no list of points, and a street with much traffic costs no more than one with little.

## Only what moves near the view

Wheels and feet press only within 100 units of the view. Each game works the tracks out from the movements that it knows anyway, so nothing is sent or stored. Players who watch the same car see the same tracks; who comes later does not see older ones. That is good enough for something that vanishes after minutes.

## Streets

`StreetSnow` already knows for each pixel whether snow lies there. It keeps that from its last picture, and prints on bare pixels are deleted when they are drawn. So the ploughs need no rule of their own.

## Drawing

One picture per sheet in view, updated at most every 50 ms and only where it changed, and every two seconds for the fading. All sheets together have 2 ms in each frame. Prints have a shaded upper and a lit lower edge, as the light comes from above. In wide views the pixels are combined; beyond a reduction of four, nothing is drawn.

## Left open

Animals leave no tracks, as only cars and people were asked for.
