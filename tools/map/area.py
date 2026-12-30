"""The part of the world that is on the map: 1408 x 1536 metres."""

import math

LON, LAT = 7.7365, 51.5430  # centre: the village of Mühlhausen
WIDTH, HEIGHT = 1408, 1536
M_LAT = 111_250.0
M_LON = 111_320.0 * math.cos(math.radians(LAT))
WEST, EAST = LON - WIDTH / 2 / M_LON, LON + WIDTH / 2 / M_LON
SOUTH, NORTH = LAT - HEIGHT / 2 / M_LAT, LAT + HEIGHT / 2 / M_LAT


def to_tiles(coordinates):
    """Longitude and latitude to metres, with the origin at the top left."""
    out = coordinates.copy()
    out[:, 0] = (coordinates[:, 0] - WEST) * M_LON
    out[:, 1] = (NORTH - coordinates[:, 1]) * M_LAT
    return out
