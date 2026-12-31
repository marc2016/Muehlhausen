# Design

- `Life.update` is told whether the player can be pushed. Until now the scene handed over a copy of the player on a bench or in a train; one flag now covers these cases and every ride.
- A teleport is still recognised by the player and the vehicle being in different places, since teleporting has to end a flight.
