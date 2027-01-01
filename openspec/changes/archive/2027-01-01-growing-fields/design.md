# Design

## Squares instead of traces

The game draws the soil in squares of 2 units. Keeping those on the server would be millions of values. The server keeps squares of 16 units (2 metres) with soil, direction of the rows and time. In the running game the exact traces stay; only what was not seen being worked is filled in from the squares, and only where the field really is.

A game reports a square once enough of it was worked by its own player. The server takes squares near the player only, refuses those with a crop that still grows, and keeps 12,000 at most. The oldest go first, those without a crop before the others.

## Growth

The stage of a crop follows from its age alone: sown, green after one day, tall after two, ripe after three. So no job on the server is needed, and all games agree. Ages are sent instead of times, because clocks differ.

## Loads

What is in a machine or trailer belongs to the vehicle, not to the player, because one player reaps and another one drives the trailer. The server keeps a number from 0 to 1 for each vehicle and tells everybody. Games send only how much was added or taken away.

Without a server everything works the same way for the time of the game.

## Pay

Tenths are counted as jobs in the saved game, as for other work, so the balance needs nothing new.
