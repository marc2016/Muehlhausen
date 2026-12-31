# Design

- The streets still say where people go. About 20 metres ahead there is a goal on either side of the street, and the one that is easier to reach is taken, so nobody crosses without a reason.
- The way there is searched on a grid of half metres (A*), where each metre has a price: pavement 1, verge 3, side of the roadway 4, grass 5, roadway 8, zebra crossing 2.
- The search takes the obstacles of the moment into account, such as parked cars. It ends after 4000 places, so that it does not hold up a frame, and whoever finds no way turns back.
- The map data stay as they are.
- The postman and the parcel driver keep the shortest way from their vehicle to the door; it is part of a timetable that is the same for all players.
