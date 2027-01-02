# Design

## Ways bit by bit

`search` in `footway.ts` is the old `footway` as a generator. It hands back after each place how much it has looked at; `Scout` runs it until the frame's share is used up. The share is counted in places, not in milliseconds, so tests give the same result on every machine. 400 places take about 1.5 ms in the test browser, and most ways are found within four frames. Meanwhile the villager stands still.

One scout serves all villagers, in the order in which they ask. Whoever gets something else to do meanwhile drops the answer. Where an answer is needed at once (somebody is called to help), the whole search still runs in one go and the others wait a frame.

## Snow on the streets

`StreetSnow.make` is a generator, too, one step for each row. Its share is counted in milliseconds, because nothing else depends on when a piece is ready. While the map is still dark everything in view is made at once, as before, so that the village does not appear with bare streets.

## Only what is near

`Fleet.sorted` existed for the villagers. The player's own checks use the same squares now; they are brought up to date once per step.

## What hides somebody

The looks of a thing depend on the season, the lights, posters, felled trees and more. Instead of following each of these, what is remembered is thrown away when the large ones change and is otherwise looked up again after one to two seconds, at a different time for each thing.

Measured with the same traffic in the furthest view, the old code used its share of time for looking and had none left to draw what was missing, so it tried again in every frame. Now it catches up.
