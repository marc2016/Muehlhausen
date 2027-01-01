"""Moves the grey cabinets and letterboxes from the middle of the pavement to its edge."""

import math

import numpy as np
import shapely
from shapely.geometry import LineString

WIDE = {"cabinet": 2.3, "letterbox": 1.8}  # metres, as they are drawn
DEEP = 0.6
REACH = 16  # So far a box may move.
PLANTS = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "thuja", "bush")


def off_the_pavement(edges, slabs, taken, buildings, barriers, things, works, doors):
    """Moves the boxes in `things` behind the pavement, where nobody has to walk around them.

    Comes after everything else has its place, and moves nothing but them. Returns those that find no room.
    """
    ways = np.minimum(np.minimum(edges[:, :, 1], edges[:, :, 2]), slabs).astype(np.int16)
    water = edges[:, :, 0].astype(np.int16)
    high, wide = ways.shape
    fences = [LineString(line) for _, line in barriers]
    near_fence = shapely.STRtree(fences)
    everything = things + works
    place = np.array([t[1:3] for t in everything], dtype=float)

    def distance(field, x, y, w):
        """How far what a field tells of is from the foot of a box at its nearest point, in metres."""
        xs = np.linspace(x - w / 2, x + w / 2, 6) - 0.5
        ys = np.linspace(y - DEEP, y, 3) - 0.5
        i, j = np.meshgrid(xs, ys)
        a, b = i.astype(int), j.astype(int)
        p, q = i - a, j - b
        value = (field[b, a] * (1 - p) + field[b, a + 1] * p) * (1 - q) + (field[b + 1, a] * (1 - p) + field[b + 1, a + 1] * p) * q
        return (float(value.min()) - 128) / 20

    def fits(n, x, y, w):
        if not (4 < x < wide - 4 and 4 < y < high - 4) or not 0.1 <= distance(ways, x, y, w) <= 1 or distance(water, x, y, w) < 0.3:
            return False
        if taken[int(y) - 1:int(y) + 1, int(x - w / 2):math.ceil(x + w / 2)].any():
            return False
        foot = shapely.box(x - w / 2, y - DEEP, x + w / 2, y)
        if any(fences[k].distance(foot) < 0.3 for k in near_fence.query(foot.buffer(0.3))):
            return False
        # Not behind a house, and not in front of a door.
        if any(o["x"] - w / 2 < x < o["x"] + o["w"] + w / 2 and -1 < o["y"] + o["h"] - y < o["h"] + 5 for o in buildings if abs(o["y"] - y) < 300):
            return False
        if any(abs(x - d) < w / 2 + 1 and -1 < y - e < 4 for d, e in doors):
            return False
        dx, dy = np.abs(place[:, 0] - x), place[:, 1] - y
        for k in np.nonzero((dx < 6) & (np.abs(dy) < 8))[0]:
            if k != n and dx[k] < w / 2 + 1.2 and -1.5 < dy[k] < (7 if everything[k][0] in PLANTS else 1.8):
                return False
        return True

    lost = []
    spots = sorted((math.hypot(i, j) / 4, i / 4, j / 4) for i in range(-4 * REACH, 4 * REACH + 1) for j in range(-4 * REACH, 4 * REACH + 1)
                   if math.hypot(i, j) <= 4 * REACH)
    for n, t in enumerate(things):
        if t[0] not in WIDE or distance(ways, t[1], t[2], WIDE[t[0]]) >= 0:
            continue
        spot = next(((round(t[1] + i, 2), round(t[2] + j, 2)) for _, i, j in spots if fits(n, t[1] + i, t[2] + j, WIDE[t[0]])), None)
        if spot:
            t[1:3] = place[n] = spot
        else:
            lost.append(t)
    things.sort(key=lambda t: (t[2], t[1]))
    return lost
