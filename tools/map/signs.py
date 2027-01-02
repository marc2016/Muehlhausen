"""Puts the signs and the street lamps where they stand in Germany: beside the street, behind the pavement.

A sign moves if it stands on a street, hangs over one, blocks the pavement or stands in a garden. It stays
on its side of the street, as that says for which traffic it is.
"""

import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point

# Width and height of the pictures in units, of which the renderer draws eight for a metre, how
# many metres a sign may move, and whether it has to stay on its side of the street.
SIGNS = {
    "place_sign": (57, 40, 24, False), "street_sign": (0, 0, 20, False), "direction_sign": (0, 0, 20, False), "parking_sign": (19, 39, 14, False),
    "zone30": (20, 41, 16, True), "living_street": (28, 39, 10, True), "give_way": (19, 39, 8, True),
    "priority": (19, 39, 18, True), "crossing": (19, 39, 6, True), "hydrant_sign": (11, 24, 8, True),
    "bus_stop": (19, 44, 3, True), "traffic_light": (13, 48, 5, True), "information": (28, 28, 8, False),
    **dict.fromkeys(("limit70", "limit50", "limit30", "no_stopping", "children", "walkers", "right_first", "stop_sign"), (19, 39, 18, True)),
    "turn_right": (19, 39, 10, True), "turn_left": (19, 39, 10, True), "no_entry": (19, 39, 8, True), "one_way": (35, 33, 5, True), "one_way_left": (35, 33, 5, True), "tunnel_sign": (19, 39, 12, True),
    "slip_sign": (57, 40, 8, False), "closed_sign": (19, 39, 6, True), "works_sign": (19, 39, 6, True),
}
LAMP = (11, 38, 14, False)
# These only move if they stand on a street: boards in the open, wide signs, and what closes a way.
LOOSE = ("place_sign", "information", "slip_sign", "closed_sign", "works_sign")
PLANTS = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "thuja")
GARDEN = ("hedge", "fence", "white", "mesh", "low_wall", "pasture")
# What is only for a paved road and not for the track or path that may be nearer
ROAD_SIGNS = ("limit70", "limit50", "limit30", "priority", "right_first", "stop_sign", "give_way", "zone30", "children", "walkers",
              "turn_right", "turn_left", "no_entry", "one_way", "one_way_left", "tunnel_sign")
TWO_POSTS = ("place_sign", "slip_sign", "information")
# Where the game parks vehicles at the roadside (`frontend/src/vehicles/parked.ts`), and the room each needs
PARKED = [(861.2, 803.6, 6.5), (870.8, 734.9, 4), (857, 860.7, 4), (869.7, 824, 7), (903, 734.3, 5), (1084, 1413.6, 7), (846, 780.6, 4),
          (930, 741, 4), (953.5, 700, 5), (1046, 745, 4), (1101.4, 1158, 4), (1089.3, 1161.2, 4)]
# How many metres a tree in front of a traffic sign has to stand aside, so that its crown does not cover the sign
TREE, SMALL_TREE = 5.25, 4.25
FREE = 0.25  # metres between a sign and the street
# Metres from a post to the edge in front of it, at least and at most: behind a pavement, and where there is none
BEHIND, ASIDE = (0.1, 0.9), (0.5, 2.2)


def size_of(t):
    """Width and height of a sign in metres."""
    if t[0] in ("street_sign", "direction_sign"):  # A letter is about 3 units wide.
        return (max(map(len, t[3])) * 3 + 9) / 8, (32 + len(t[3]) * 9) / 8
    wide, high, *_ = LAMP if t[0] == "street_lamp" else SIGNS[t[0]]
    return wide / 8, high / 8


def misfit(street, pavement):
    """How many metres a post stands too near to the street or too far from it, if both edges are so far away."""
    behind = (pavement < 1.8) & (street < 4.5)
    over = np.maximum(BEHIND[0] - pavement, pavement - BEHIND[1])
    return np.maximum(0, np.where(behind, over, np.maximum(ASIDE[0] - street, street - ASIDE[1])))


# Where the real street has no lamps, as the owner of the village says: x, y and how far around, in metres.
UNLIT = ((1029, 582, 8), (1034, 549, 8), (1040, 515, 8))  # Mühlhauser Berg


def unlit(things):
    """Takes away the lamps of streets that have none."""
    things[:] = [t for t in things if t[0] != "street_lamp" or all(math.dist(t[1:3], place[:2]) > place[2] for place in UNLIT)]


def to_the_roadside(edges, pavement, slabs, lines, road, taken, tracks, buildings, barriers, things, works, doors, gates, parked):
    """Moves the signs and lamps in the lists to the best place beside the street; returns those that stay on one.

    `pavement` and `slabs` are fields like `edges`, the second one also with paths and drives. `lines` are the
    middles of the streets. Signs keep away from the `gates` of level crossings, which have signs of their own,
    and from the places in `parked`.
    """
    paved = edges[:, :, 1].astype(np.int16)
    street = np.minimum(edges[:, :, 1], edges[:, :, 2]).astype(np.int16)
    water = edges[:, :, 0].astype(np.int16)
    high, wide = street.shape
    limit = 128 + 20 * FREE
    fences = [LineString(line) for _, line in barriers]
    near_fence = shapely.STRtree(fences)
    middles = shapely.STRtree(lines)
    pavement, slabs = pavement.astype(np.int16), slabs.astype(np.int16)
    rails = shapely.union_all([LineString(r) for r in tracks])
    shapely.prepare(rails)
    houses = np.array([[o[k] for k in "xywh"] for o in buildings], dtype=float)
    ways = np.array(doors, dtype=float)
    everything = things + works
    place = np.array([t[1:3] for t in everything], dtype=float)
    plants = np.array(sorted((o[1], o[2], SMALL_TREE if o[0] == "blossom" else TREE) for o in everything if o[0] in PLANTS), dtype=float).reshape(-1, 3)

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

    def metres(field, x, y):
        x, y = min(max(x - 0.5, 0), wide - 1.001), min(max(y - 0.5, 0), high - 1.001)
        a, b = int(x), int(y)
        p, q = x - a, y - b
        return float((field[b, a] * (1 - p) + field[b, a + 1] * p) * (1 - q) + (field[b + 1, a] * (1 - p) + field[b + 1, a + 1] * p) * q - 128) / 20

    def fenced(x, y):
        """Does the fence of a garden stand between this place and the street?"""
        line = lines[middles.nearest(Point(x, y))]
        way = LineString([(x, y - 0.3), line.interpolate(line.project(Point(x, y)))])
        return any(barriers[k][0] in GARDEN and fences[k].crosses(way) for k in near_fence.query(way))

    def hidden(t, x, y):
        """Does a tree in front of a traffic sign cover it?"""
        if t[0] not in ROAD_SIGNS:
            return False
        a, b = np.searchsorted(plants[:, 0], (x - TREE, x + TREE))
        near = plants[a:b]
        return bool(((np.abs(near[:, 0] - x) < near[:, 2]) & (near[:, 1] - y > 0) & (near[:, 1] - y < 8)).any())

    def weight(t):
        """How far a sign goes to stand a metre better. A lamp may as well stand some metres further along the street."""
        return 15 if t[0] == "street_lamp" else 6

    def wrong(t, x, y):
        """How badly this place suits a sign, as if it were metres away."""
        if t[0] in LOOSE:
            return 0
        covers = any(abs(g[0] - x) < 2.5 + size_of(t)[0] / 2 and -2 < y - g[1] < 5 for g in gates)
        return 8 * covers + weight(t) * float(misfit(metres(paved if t[0] in ROAD_SIGNS else street, x, y), metres(pavement, x, y))) + 8 * fenced(x, y) + 8 * hidden(t, x, y)

    def around(t, x, y, room):
        """The places near a sign, the most promising ones first: distance and misfit together, x and y."""
        fine = 4 if room <= 8 else 2
        steps = np.arange(-fine * room, fine * room + 1) / fine
        i, j = (v.ravel() for v in np.meshgrid(steps, steps))
        a, b, far = np.round(x + i, 2), np.round(y + j, 2), np.hypot(i, j)
        near = (far <= room) & (a > 1) & (a < wide - 2) & (b > 1) & (b < high - 2)
        a, b, cost = a[near], b[near], far[near]
        if t[0] not in LOOSE:
            u, v = (a - 0.5).astype(int), (b - 0.5).astype(int)
            p, q = a - 0.5 - u, b - 0.5 - v
            at, near, beyond = ((((f[v, u] * (1 - p) + f[v, u + 1] * p) * (1 - q) + (f[v + 1, u] * (1 - p) + f[v + 1, u + 1] * p) * q) - 128) / 20
                          for f in (street, paved if t[0] in ROAD_SIGNS else street, pavement))
            cost = cost + weight(t) * misfit(near, beyond)
            good = at > FREE - 0.01
            a, b, cost = a[good], b[good], cost[good]
        order = np.argsort(cost, kind="stable")
        return zip(cost[order].tolist(), a[order].tolist(), b[order].tolist())

    def board(x, y, w, h):
        return lowest(street, x - w / 2, x + w / 2, y - h, y - 0.6)[1]

    def fits(n, t, x, y, w, h, foot):
        lamp = t[0] == "street_lamp"
        half = w / 2 if t[0] in TWO_POSTS else 0.15 if t[0] not in LOOSE else 0.4
        if not (w < x < wide - w and h < y < high - 2):
            return False
        a, b, c = int(x - half), math.ceil(x + half), int(y)
        if road[int(y - 0.1), int(x)] or any(math.dist((x, y), spot[:2]) < spot[2] for spot in parked):
            return False
        if t[0] not in LOOSE and metres(slabs, x, y) < 0.2 < metres(pavement, x, y):  # On a path or a drive
            return False
        # Not in a house, and not hidden by the roof of one.
        if taken[c - 1:c + 1, a:b].any() or ((houses[:, 0] - w / 2 < x) & (x < houses[:, 0] + houses[:, 2] + w / 2) & (houses[:, 1] + houses[:, 3] - y > -1) & (houses[:, 1] - y < 5)).any():
            return False
        base = LineString([(x - half, y - 0.3), (x + half, y - 0.3)])
        room = 0.5 if t[0] in LOOSE else 0.3
        if any(fences[k].distance(base) < room for k in near_fence.query(base.buffer(room))) or rails.distance(base) < 4:
            return False
        if ((abs(x - ways[:, 0]) < max(half, 0.4) + 1.2) & (y - ways[:, 1] > -1) & (y - ways[:, 1] < 4)).any():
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
                if dx[k] < (1 if lamp else 2.5 + w / 2) and -1.5 < dy[k] < (1.5 if lamp else 8):
                    return False
            elif o[0] == "car":
                if dx[k] < half + 2 and -1.5 < dy[k] < 6:
                    return False
            elif dx[k] < max(half, 0.4) + 1.3 and -1 < dy[k] < 1.6:
                return False
        return stands_free(x, y, foot)  # The slowest question comes last.

    def same_side(a, b):
        for s in np.linspace(0, 1, max(2, math.ceil(math.dist(a, b) * 2))):
            x, y = a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s
            if street[int(y), int(x)] < 122:
                return False
        return True

    lost = []
    for n, t in enumerate(everything):
        if t[0] not in SIGNS and t[0] != "street_lamp":
            continue
        (w, h), (x, y) = size_of(t), t[1:3]
        free, over, bad = stands_free(x, y, w), board(x, y, w, h), wrong(t, x, y)
        if free and over < 0.02 and not bad:
            continue
        _, _, room, stays = SIGNS.get(t[0], LAMP)
        best = None
        # If there is no room for the whole width, it is enough that the post stands beside the street.
        for foot in (w, w if t[0] in TWO_POSTS else 0.6):
            for cost, a, b in around(t, x, y, room):
                if best and cost >= best[0]:
                    break
                if t[0] not in LOOSE:
                    cost = math.dist((x, y), (a, b)) + wrong(t, a, b)
                if best and cost >= best[0] or not fits(n, t, a, b, w, h, foot) or stays and not same_side((x, y), (a, b)):
                    continue
                cost += 25 * board(a, b, w, h)
                if best is None or cost < best[0]:
                    best = cost, a, b
            if best:
                break
        if best and (not free or best[0] < 25 * over + bad):
            t[1:3] = place[n] = best[1:]
        elif not free:
            lost.append(t)
    return lost
