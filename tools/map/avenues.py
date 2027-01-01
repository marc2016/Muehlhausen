"""The avenues along the country roads, and the roads with a line at each edge.

`source/avenues.json` holds them as the aerial images of Geobasis NRW show them: for each road the
distance of every tree along it in metres, once for its right-hand and once for its left-hand side,
and belts of trees and bushes that stand beside it. Street photos of Mapillary show the same rows.
"""

import json
import math
import random
from pathlib import Path

from shapely import STRtree
from shapely.geometry import LineString, Point
from shapely.ops import linemerge, substring

PLANTS = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "bush")
SIGNS = ("place_sign", "traffic_light", "street_sign", "give_way", "priority", "zone30", "crossing", "bus_stop")


def read():
    return json.loads((Path(__file__).parent / "source" / "avenues.json").read_text())["roads"]


def line_of(road, roads):
    """The road between its two ends, in the direction in which its trees were counted."""
    parts = [line for g, p in roads if p.get("name") == road["street"] for line in getattr(g, "geoms", [g])]
    ends = [Point(road["from"]), Point(road["to"])]
    # A crossroads ends a merged line, so the way is followed piece by piece.
    way, here, left = [], ends[0], parts
    while here.distance(ends[1]) > 1:
        line = min(left, key=lambda g: (min(Point(g.coords[0]).distance(here), Point(g.coords[-1]).distance(here)) > 1,
                                        min(Point(g.coords[0]).distance(ends[1]), Point(g.coords[-1]).distance(ends[1]))))
        left = [g for g in left if g is not line]
        points = [p[:2] for p in line.coords]
        if Point(points[0]).distance(here) > Point(points[-1]).distance(here):
            points.reverse()
        if Point(points[0]).distance(here) > 1:
            raise ValueError(f"{road['street']} has a gap at {here}")
        way.append(points)
        here = Point(points[-1])
    merged = linemerge([LineString(p) for p in way]) if len(way) > 1 else LineString(way[0])
    return merged if Point(merged.coords[0]).distance(ends[0]) < 1 else LineString(merged.coords[::-1])


def beside(line, at, off):
    """The place beside the line, to the right of it if `off` is above zero."""
    a, b = line.interpolate(max(0, at - 2)), line.interpolate(min(line.length, at + 2))
    q, long = line.interpolate(at), a.distance(b)
    return q.x - (b.y - a.y) / long * off, q.y + (b.x - a.x) / long * off


def line_up(roads, width_of, free, things):
    """Plant the avenues. Returns the roads with a line at each edge, for the renderer.

    `width_of` says how wide a street is in the game; `free` whether a tree may stand at a place.
    """
    edged = []
    luck = random.Random(452)
    for road in read():
        line = line_of(road, roads)
        half = width_of(road["street"]) / 2
        marked = substring(line, *road["edged"]) if road.get("edged") else None
        if marked:
            edged.append([[round(x, 1), round(y, 1)] for x, y in marked.coords])
            # Nobody lights a road between the fields.
            things[:] = [t for t in things if t[0] != "street_lamp" or marked.distance(Point(t[1:3])) > 9]
        near = [t for t in things if line.distance(Point(t[1:3])) < 40]
        signs = [t for t in near if t[0] in SIGNS]
        tree = STRtree([Point(t[1:3]) for t in near if t[0] in PLANTS])
        new = []

        def plant(kind, x, y, room):
            if not free(x, y) or len(tree.query(Point(x, y), "dwithin", room)) or any(math.dist((x, y), t[1:3]) < room for t in new):
                return False
            if any(abs(t[1] - x) < 4.5 and -1 < y - t[2] < 8 or math.dist((x, y), t[1:3]) < 2 for t in signs):
                return False  # It would hide the sign behind it.
            new.append([kind, round(x, 2), round(y, 2)])
            return True

        for side in (1, -1):
            for at in road["right" if side > 0 else "left"]:
                for more in (1.5, 2.1, 2.8, 3.6):
                    if plant("tree", *beside(line, at, side * (half + more)), 3):
                        break
        for start, end, side, deep in road.get("belts", ()):
            for at in range(start, end, 4):
                for off in range(4, deep, 4):
                    if luck.random() < 0.8:
                        x, y = beside(line, at + luck.random() * 3, side * (half + off + luck.random() * 3))
                        plant(luck.choices(("tree", "bush", "spruce"), (55, 40, 5))[0], x, y, 2)
        things += new
    things.sort(key=lambda t: (t[2], t[1]))
    return edged
