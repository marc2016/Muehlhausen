# Design

- **Buses are trips of `Traffic` with a fixed way.** Stopping for people, trains, lights and other cars, the whistle, and handing the vehicle over to the player then work as for every other car. A timetable as for the post would have needed all of that again.
- **They are vehicles of the fleet**, at the end of the list, so that other players see who drives one. As with all traffic, each player has buses of their own until somebody drives one.
- **Far from the player a bus glides** along its lane without looking around, which costs next to nothing. Near the view it drives like the other cars.
- **Stops come from the map.** `build_map.py` puts each stop of OpenStreetMap at its side of the street and keeps the name. The line is a list of names and places in between; the way is the shortest one through them that never turns round on the spot. Where the data has a stop on one side only, the bus stops there in that direction only.
- **Passengers are passers-by.** Someone who comes past a stop may decide to wait, and whoever gets off walks on as a passer-by, so nobody appears out of nowhere.
- **A bus never blocks a street for good.** After 40 seconds in a jam it no longer waits for the other cars.
- **A bus that the player leaves** stays until nobody has been near it for a while, then it is back on the line.
