# Design

## Goods are found in the map, not listed twice

`stock()` turns things such as `pallet_stack` of `world.json` into single pieces with a first
place. The map leaves those things out, so nothing stands there twice. The map file does not change.

## Two kinds of marks

`lifted` says that a piece has left its first place, and `cargo` that one stands somewhere else.
Both end after a day, so the yards tidy themselves and nobody can lose a pallet for good. The
number of a `cargo` mark holds the ware, its turn and its level. `taken` with a number from 1 on
takes the cargo of that level away; 0 stays what it was for beer and heaps.

## The fork moves by itself

Phones have few buttons. In front of a stack the fork goes to the height that is needed, and one
button lifts, sets down or stacks. It is offered once the fork is there.

## A load is told like that of a trailer

The server knows loads as a vehicle with a few small numbers. A forklift sends its ware and the
height of its fork that way, so the protocol stays as it is.

## Streets stay free

Nothing can be set down within 4.5 metres of the middle of a street or lane, because the cars of
the villagers would wait there for a day. Yards are paved like streets, so the net of streets
decides and not the paving.

## Nobody gets stuck

What appears where somebody stands blocks nobody until they have stepped away.
