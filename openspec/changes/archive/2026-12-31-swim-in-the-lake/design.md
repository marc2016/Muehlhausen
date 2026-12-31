# Design

## The place says who swims

As with benches, whoever is on foot at a place in open lake water swims. Neither the server nor a saved game has to say more, and other players look the same without a new message. The distance from the shore gives the depth: two stages of wading, then swimming.

## Water is free for the player only

`blocked` still says that the lake is in the way, so vehicles, animals, villagers, camps and landing places stay out of it. `Fleet.afoot` holds the obstacles of the player on foot, without the lake. `GameMap.forSwimmers` is the same map for the navigation and for loading a game. The navigation makes water expensive, so it leads swimmers to the shore, but nobody on land through the lake.

## Winter

When the lake thaws, whoever stood on the ice is still brought ashore. Between the other seasons a swimmer stays where they are.
