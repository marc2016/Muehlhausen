"""The part of the world that is on the map: 1408 x 2560 metres.

The map grows only at its southern and eastern edge, so that every place keeps its position.
"""

import math

LON, LAT = 7.7365, 51.5430  # the village of Mühlhausen
WIDTH, HEIGHT = 1408, 2560
VILLAGE = 1536  # The first map ended here. What lies south of it, the Bimbergtal, came later.
M_LAT = 111_250.0
M_LON = 111_320.0 * math.cos(math.radians(LAT))
WEST, EAST = LON - WIDTH / 2 / M_LON, LON + WIDTH / 2 / M_LON
NORTH = LAT + VILLAGE / 2 / M_LAT
SOUTH = NORTH - HEIGHT / M_LAT


def to_tiles(coordinates):
    """Longitude and latitude to metres, with the origin at the top left."""
    out = coordinates.copy()
    out[:, 0] = (coordinates[:, 0] - WEST) * M_LON
    out[:, 1] = (NORTH - coordinates[:, 1]) * M_LAT
    return out
