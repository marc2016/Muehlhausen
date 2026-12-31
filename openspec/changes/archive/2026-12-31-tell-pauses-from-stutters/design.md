# Design

## Telling a pause from a frozen page

While the display is open, a timer goes off every 100 ms. In a frozen page no timer goes off; when the browser only asks for no frames, it does, though perhaps only once a second in a covered window. A wait of more than a second is a pause if no silence between two signs of life took half of it or more.

The visibility and the focus of the page are not enough: the wait happens although the page counts as visible, and a window without focus can be in full view beside another one.

A graphics chip that hangs for more than a second while the page keeps running looks the same. So pauses are listed with their number and length instead of being dropped, and shorter waits stay stutters.

## Building the map

The first frames plan the gardens of the whole village and draw everything in view, behind a dark screen. Their stutters stay in the figures under a name of their own, because they make the start longer, but nobody feels them.
