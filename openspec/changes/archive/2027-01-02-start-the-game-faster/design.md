# Design

## Measured

With the browser test's page, a phone's size and a tap as soon as the title is drawn, old and new by turns on the same machine: 5.7 to 5.8 seconds before, 4.5 to 4.7 after. About 0.6 seconds of the old time were spent waiting for the map's pictures.

## Helpers start with the page

A module worker needs the page's own thread to begin. Opening the map keeps that thread busy for some seconds, so a worker made there, or right before, did nothing in that time. `standBy` in `painter.ts` and `ahead.ts` makes both when the page opens; `prepare` gives the painter its map as soon as that has arrived.

`NEAR_START` lists the kinds of vehicles that are seen first. A test fails when another kind is parked near the start and is not in the list.

## Work after the village is shown

More work in helpers also slows the page's own thread, as they share the memory. So the overview and the shapes of all other vehicles wait for `reveal`. The mini map is empty for a moment.

## Less work for the same result

- `unpack.ts`: nearly all pixels are like their neighbours, which is tested first. `squares.ts` finds squares of one number without adding them up.
- Hedges, gullies, parked cars, craft sites and garages are looked up by place instead of comparing each with all.
- Beds are laid out in blocks when they are needed.
- The list of solid things was made anew for each thing of the map.
- `PixelCanvas.fill` looks only at the part of the picture that the shape covers.

Old and new were compared on the real map: the numbers of the pictures, blocked places, the drawn ground at six places, hedges, parked cars, beds and plants are the same. Only some homes of birds differ, as they now ask for a place to land when they are first seen.

## Left out

Building the map itself in parts over several frames. It would touch the whole scene, and the time until the village is seen would stay the same.
