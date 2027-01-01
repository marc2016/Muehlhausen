# Design

## Who drives

A villager drives through `Traffic`, as with buses and called vehicles. The player has the seat beside them: `Fleet.seat` gets a driver of `null` for a villager. `fleet.ridden` is then the vehicle and `fleet.driven` stays `null`, so everything that asks "on foot?" works as for riding along with another player.

## The way

`rides/way.ts` plans from the street on which the vehicle is to a goal, over pairs of corners, so that nobody turns round in the middle of a street unless it saves a long detour. Which streets are allowed is a parameter (`Streets`), because a horse-drawn carriage is to use tracks and avoid the main road later. Driving around prefers the streets that were used least, so that it gets to every part of the map, and never leads off the map.

## What others see

`fleet.ride` tells the vehicle as if the player drove it. Other games already know what to do with that, and friends can get in. The protocol stays as it is.

## Money

The fare is added to `shop.spent`. It is never more than the player has, so nobody is stuck in a taxi.
