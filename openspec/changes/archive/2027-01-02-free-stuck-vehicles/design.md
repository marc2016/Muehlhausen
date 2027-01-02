# Design

## Parked vehicles

`parked()` only looked at the rim of a vehicle, so a post in the middle of a long one was not seen. It now looks at a grid under the vehicle as well, as fine as the points of the rim. A car whose model does not fit is replaced by a small one, as before; a tractor in front of a barn moves three metres on. Order and number of the vehicles stay the same, as other players know them by their number.

## The burst pipe

A car swung out a little, saw somebody coming and stopped with its side in the other lane. Whoever came then stopped as well, and the rule for circles let the one pass that had nothing in its way: always the other one. By then the next one was there. Going back was only meant for cars that wait for nobody. It now also counts when the one it waits for is waiting for it. Back in its lane it holds nobody up, and goes once there is a gap.

With 280 different draws of cars the longest wait fell from 155 to 21 seconds, and no car touched the hole.
