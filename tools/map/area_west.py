"""The second part of the map: 960 metres more in the west, with the village of Uelzen.

build_map.py builds it on its own, with an origin at its own top left corner, and joins it to the
first part. So nothing in Mühlhausen moves. It reaches a little into the first part, because what
lies at the seam has to know its neighbours.
"""

import area
from area import HEIGHT, M_LAT, M_LON, NORTH, SOUTH, VILLAGE  # noqa: F401

GROWN = 960  # metres; the height data need a multiple of 16
OVERLAP = 64
WIDTH = OLD_EAST = GROWN + OVERLAP
PART, SOURCE = "west", "source/west"
HOME = False
BEFORE = GROWN
WEST = area.WEST - GROWN / M_LON
EAST = WEST + WIDTH / M_LON


def to_tiles(coordinates):
    """Longitude and latitude to metres, with the origin at the top left of this part."""
    out = area.to_tiles(coordinates)
    out[:, 0] += GROWN
    return out
