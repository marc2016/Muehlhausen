"""The first part of the map: 2176 x 2560 metres with Mühlhausen, its valley and the lake.

Every place keeps its position when the map grows. So its origin stays where the first map had its
top left corner, and what lies west of it, in area_west.py, has an x below zero.
"""

import math

LON, LAT = 7.7365, 51.5430  # the village of Mühlhausen
WIDTH, HEIGHT = 2176, 2560
OLD_EAST = 1408  # The first map ended here in the east. What lies beyond, with the lake and Lünern, came last.
VILLAGE = 1536  # The first map ended here. What lies south of it, the Bimbergtal, came later.
M_LAT = 111_250.0
M_LON = 111_320.0 * math.cos(math.radians(LAT))
PART, SOURCE = "home", "source"  # This is the part with the village of Mühlhausen; where its data lie.
HOME = True
BEFORE = 0  # metres from the left edge of the part to the origin of the map
WEST = LON - OLD_EAST / 2 / M_LON
EAST = WEST + WIDTH / M_LON
NORTH = LAT + VILLAGE / 2 / M_LAT
SOUTH = NORTH - HEIGHT / M_LAT


def to_tiles(coordinates):
    """Longitude and latitude to metres, with the origin at the top left."""
    out = coordinates.copy()
    out[:, 0] = (coordinates[:, 0] - WEST) * M_LON
    out[:, 1] = (NORTH - coordinates[:, 1]) * M_LAT
    return out
