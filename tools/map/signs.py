"""Moves the signs that stand on a street, or whose board hangs over one, to the roadside."""

import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point

# Width and height of the pictures in pixels, of which the renderer draws eight for a metre, how
# many metres a sign may move, and whether it has to stay on its side of the street.
SIGNS = {
    "place_sign": (57, 40, 24, False), "street_sign": (0, 0, 20, False), "direction_sign": (0, 0, 20, False), "parking_sign": (19, 37, 14, False),
    "zone30": (21, 39, 16, True), "living_street": (28, 37, 10, True), "give_way": (19, 37, 8, True),
    "priority": (19, 37, 12, True), "crossing": (19, 37, 4, True), "hydrant_sign": (11, 24, 8, True),
    "bus_stop": (17, 42, 2, True), "traffic_light": (13, 48, 5, True), "information": (28, 28, 8, False),
    **dict.fromkeys(("limit70", "limit50", "limit30", "no_stopping", "children", "walkers", "right_first", "stop_sign"), (19, 37, 9, False)),
    "slip_sign": (57, 40, 8, False), "closed_sign": (19, 37, 6, True), "works_sign": (19, 37, 6, True),
}
PLANTS = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "thuja")
TWO_POSTS = ("place_sign", "slip_sign", "information")
FREE = 0.25  # metres between a sign and the street


def size_of(t):
    """Width and height of a sign in metres."""
    if t[0] in ("street_sign", "direction_sign"):  # A letter is up to 3.2 pixels wide.
        return (max(map(len, t[3])) * 3.2 + 9) / 8, (32 + len(t[3]) * 9) / 8
    return SIGNS[t[0]][0] / 8, SIGNS[t[0]][1] / 8


def off_the_street(edges, road, taken, tracks, buildings, barriers, things, works, doors):
    """Moves the signs in the lists to the nearest place beside the street; returns those without one."""
    street = np.minimum(edges[:, :, 1], edges[:, :, 2]).astype(np.int16)
    water = edges[:, :, 0].astype(np.int16)
    high, wide = street.shape
    limit = 128 + 20 * FREE
    fences = [LineString(line) for _, line in barriers]
    near_fence = shapely.STRtree(fences)
    rails = shapely.union_all([LineString(r) for r in tracks])
    everything = things + works
    place = np.array([t[1:3] for t in everything], dtype=float)

    def lowest(field, x0, x1, y0, y1):
        """The smallest value in a box, and which part of it is street."""
        # The middle of a square metre is half a metre from its edge.
        xs = np.clip(np.linspace(x0, x1, max(2, math.ceil((x1 - x0) * 2) + 1)) - 0.5, 0, wide - 1.001)
        ys = np.clip(np.linspace(y0, y1, max(2, math.ceil((y1 - y0) * 2) + 1)) - 0.5, 0, high - 1.001)
        i, j = np.meshgrid(xs, ys)
        a, b = i.astype(int), j.astype(int)
        p, q = i - a, j - b
        value = (field[b, a] * (1 - p) + field[b, a + 1] * p) * (1 - q) + (field[b + 1, a] * (1 - p) + field[b + 1, a + 1] * p) * q
        return value.min(), (value < 128).mean()

    def stands_free(x, y, w):
        return lowest(street, x - w / 2, x + w / 2, y - 0.6, y)[0] >= limit and \
            lowest(water, x - w / 2, x + w / 2, y - 0.6, y)[0] >= limit

    def board(x, y, w, h):
        return lowest(street, x - w / 2, x + w / 2, y - h, y - 0.6)[1]

    def fits(n, t, x, y, w, h):
        half = w / 2 if t[0] in TWO_POSTS else 0.4
        if not (w < x < wide - w and h < y < high - 2) or not stands_free(x, y, w):
            return False
        a, b, c = int(x - half), math.ceil(x + half), int(y)
        if road[int(y - 0.1), int(x)]:
            return False
        # Not in a house, and not hidden by the roof of one.
        if taken[c - 1:c + 1, a:b].any() or any(o["x"] - w / 2 < x < o["x"] + o["w"] + w / 2 and -1 < o["y"] + o["h"] - y < o["h"] + 5 for o in buildings if abs(o["y"] - y) < 300):
            return False
        foot = LineString([(x - half, y - 0.3), (x + half, y - 0.3)])
        if any(fences[k].distance(foot) < 0.5 for k in near_fence.query(foot.buffer(0.5))) or rails.distance(foot) < 4:
            return False
        if any(abs(x - d) < half + 1.2 and -1 < y - e < 4 for d, e in doors):
            return False
        dx, dy = np.abs(place[:, 0] - x), place[:, 1] - y
        for k in np.nonzero((dx < 12) & (np.abs(dy) < 12))[0]:
            o = everything[k]
            if k == n:
                continue
            if o[0] in SIGNS:  # Two boards must not cover each other.
                v, g = size_of(o)
                if dx[k] < (w + v) / 2 + 0.2 and -g < -dy[k] < h:
                    return False
            elif o[0] in PLANTS:  # It would hide the sign.
                if dx[k] < 2.5 + w / 2 and -1.5 < dy[k] < 8:
                    return False
            elif o[0] == "car":
                if dx[k] < half + 2 and -1.5 < dy[k] < 6:
                    return False
            elif dx[k] < half + 1.3 and -1 < dy[k] < 1.6:
                return False
        return True

    def same_side(a, b):
        for s in np.linspace(0, 1, max(2, math.ceil(math.dist(a, b) * 2))):
            x, y = a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s
            if street[int(y), int(x)] < 122:
                return False
        return True

    lost = []
    for n, t in enumerate(everything):
        if t[0] not in SIGNS:
            continue
        (w, h), (x, y) = size_of(t), t[1:3]
        free, over = stands_free(x, y, w), board(x, y, w, h)
        if free and over < 0.02:
            continue
        _, _, room, stays = SIGNS[t[0]]
        best = None
        spots = sorted((math.hypot(i, j) / 2, i / 2, j / 2) for i in range(-2 * room, 2 * room + 1) for j in range(-2 * room, 2 * room + 1) if math.hypot(i, j) <= 2 * room)
        for far, i, j in spots:
            if best and far >= best[0]:
                break
            a, b = round(x + i, 2), round(y + j, 2)
            if not fits(n, t, a, b, w, h) or stays and not same_side((x, y), (a, b)):
                continue
            cost = far + 25 * board(a, b, w, h)
            if best is None or cost < best[0]:
                best = cost, a, b
        if best and (not free or best[0] < 25 * over):
            t[1:3] = place[n] = best[1:]
        elif not free:
            lost.append(t)
    return lost
