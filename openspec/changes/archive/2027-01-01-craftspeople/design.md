# Design

## Everything follows from the clock

As with the post, where a van is and what has been done follows from the map and the real time alone, so that all players see the same without any message. Each van has a timetable over four laps of the round that the parcel van drives, so that it has different customers each time. The colour of a house follows from how often the timetable has begun again, and so does whether a lamp is broken.

## One crew is a delivery

`Crew` extends `Delivery`, which already stops for players, drives around parked cars, waits for trains and can be lent. It adds what somebody does at the stop (`Routine`) and everything around it.

## Places are found on the map

`sites.ts` looks at each stop for what fits there: a roof wide enough for the hole, a plastered front for the painter, a lawn without bushes, a lamp or a free piece of lane. Work with few places is planned first.

## Painted houses

The ground and the far houses are drawn in a worker with its own map. The painter tells it the new walls, and only the pieces with these houses are drawn again.
