# Design

## Context

Vehicles have a number that is the same in every game, and only what a player drives is sent. Passers-by are made up by each game on its own.

## Decisions

- **Each game has its own traffic**, like the passers-by. Sending it would need a server that knows the streets. The cars come from a fixed stock of 24 at the end of the list of vehicles, so once a player takes one, all others see it by its number. If another player takes a car that drives here, it leaves the traffic here.
- **Cars follow the lane, not the steering of the player.** A point runs along the lane and pulls the car behind it, which gives smooth bends without ever getting stuck. The way ahead is played through a few times a second for several distances from the lane; the first one with room wins.
- **Only streets that lead somewhere.** Dead ends are cut off the net, so nobody has to turn round. At the rim of the map cars drive away.
- **Circles are broken.** Where cars wait for each other in a circle for 2.5 seconds, one of them goes on.
- **The driver becomes a passer-by** with the same clothes and walks on along the street.

## Risks

- Two players in the same place see different cars. Accepted, as with passers-by.
- Two vehicles left by players side by side can close a street. Cars then wait and disappear once out of sight.
