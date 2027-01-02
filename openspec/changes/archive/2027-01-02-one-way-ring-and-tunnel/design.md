# Design

## Where the facts come from

The pieces of the ring and their direction are those of OpenStreetMap, by way of Overture Maps. Where there are three lanes was read from the aerial images of NRW. That the tunnel reaches from the Ringtunnel to the Kantstraße, with the town hall and the post office on it, is what Marc says; OpenStreetMap has its western part as an open cutting. The western entrance lies just before the fork of Kantstraße and Beethovenring. All of it is in `source/town/ring.json`.

## Two levels without a second map

Nothing is stored about who is up and who is down, and nothing new goes over the network. In the strip above the tunnel, whatever is heavy is always in the tunnel, and whoever walks or rides something light is always on the square. `GameMap.forDrivers` is the same map with the street of the tunnel in that strip, as `forSwimmers` is for the lake. Fleet and traffic leave out who is on the other level.

So no car can cross the strip on the square. Bollards beside it show that, and with it where the tunnel runs. Walls and ivy above both ends keep walkers from the ramps.

## Looking into the tunnel

For whoever is not in it, a vehicle is cut off at the entrance, and is not drawn behind it. For whoever is in it, pictures of the tunnel lie above the town, the night and the weather, and the vehicles in it above these. They are painted one by one while somebody drives near.

## Not done

- Nobody gets out in the tunnel, and nobody walks or cycles through it.
- The signs face the player, as all signs in the game. So an arrow points to where the street leads on the screen.
