"""The railway loop around the village, drawn by hand in source/loop.json.

It is laid after everything else stands on the map, and draws no lots, so that nothing else moves:
what stands in its way is taken out.
"""

import json
import math
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, Point

PLANTS = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "thuja", "bush")
STEP = 6  # metres between two points of a bend


def bend(a, b, c, radius):
    """The points of a bend at b, on the way from a to c."""
    a, b, c = (np.array(p, float) for p in (a, b, c))
    into, out = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b)
    half = math.acos(np.clip(into @ out, -1, 1)) / 2
    middle = b + (into + out) / np.linalg.norm(into + out) * radius / math.sin(half)
    start, end = (b + way * radius / math.tan(half) - middle for way in (into, out))
    first = math.atan2(start[1], start[0])
    turn = (math.atan2(end[1], end[0]) - first + math.pi) % math.tau - math.pi
    count = max(2, math.ceil(abs(turn) * radius / STEP))
    angles = first + turn * np.arange(count + 1) / count
    return [tuple(middle + radius * np.array([math.cos(t), math.sin(t)])) for t in angles]


def lay(track):
    """The new track, clockwise from west to east, and the whole loop with its share of `track`.

    `track` is the northern track of the line, from east to west.
    """
    plan = json.loads((Path(__file__).parent / "source" / "loop.json").read_text())

    def corner(end):
        """Where the loop would meet the straight piece of the track, and that piece."""
        (ax, ay), (bx, by) = next(p for p in zip(track, track[1:]) if p[1][0] <= end["on"] <= p[0][0])
        return (end["x"], ay + (by - ay) * (end["x"] - ax) / (bx - ax)), (ax, ay), (bx, by)

    first, before, _ = corner(plan["west"])
    last, _, after = corner(plan["east"])
    corners = [(*first, plan["west"]["radius"]), *plan["corners"], (*last, plan["east"]["radius"])]
    around = [before, *(c[:2] for c in corners), after]
    new = [p for a, (x, y, r), c in zip(around, corners, around[2:]) for p in bend(a, (x, y), c, r)]
    new = [[round(float(x), 2), round(float(y), 2)] for x, y in LineString(new).simplify(0.03).coords]
    shared = [p for p in track if new[0][0] < p[0] < new[-1][0]]
    return new, new + shared


def clear(new, things, barriers, *spots):
    """Takes everything out of the way of the new track; `spots` are lists of places in the streets."""
    line = LineString(new)
    things[:] = [t for t in things if line.distance(Point(t[1:3])) > (7 if t[0] in PLANTS else 4)]
    for places in spots:
        places[:] = [p for p in places if line.distance(Point(p[:2])) > 4]
    left = []
    for kind, points in barriers:
        fence = LineString(points)
        if fence.distance(line) > 4:
            left.append([kind, points])
            continue
        rest = fence.difference(line.buffer(4))
        left += [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords]]
                 for part in getattr(rest, "geoms", [rest]) if part.length > 1]
    barriers[:] = left
