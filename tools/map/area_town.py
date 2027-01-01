"""The third part of the map: 2176 metres more in the west, with the middle of the town of Unna.

Like area_west.py it has an origin at its own top left corner and is built on its own. It is joined
last of all, so no house of Mühlhausen or Uelzen changes its number.
"""

import area
from area import HEIGHT, M_LAT, M_LON, NORTH, SOUTH, VILLAGE  # noqa: F401
from area_west import GROWN as SEAM

GROWN = 2176  # metres; the height data need a multiple of 16
OVERLAP = 64
WIDTH = OLD_EAST = GROWN + OVERLAP
BEFORE = SEAM + GROWN
PART, SOURCE = "town", "source/town"
HOME = False
WEST = area.WEST - BEFORE / M_LON
EAST = WEST + WIDTH / M_LON


def to_tiles(coordinates):
    """Longitude and latitude to metres, with the origin at the top left of this part."""
    out = area.to_tiles(coordinates)
    out[:, 0] += BEFORE
    return out
