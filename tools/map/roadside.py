"""Railings, guard rails, poles and yellow signs beside the streets, as street photos show them.

`source/roadside.json` holds them, read by eye: lines and poles as distances from a street, to the
right of it if `side` is 1 (seen from `start` to `end`), and single signs by their place in metres on the map.
"""

import json
import math
from pathlib import Path

import numpy as np
from shapely import STRtree
from shapely.geometry import LineString, Point, box
from shapely.ops import linemerge

from avenues import beside


MADE_UP = ("hedge", "fence", "white", "mesh", "low_wall")  # fences around gardens that no photo shows


def street_of(row, roads):
    """The street in the direction from `start` to `end`."""
    ends = [Point(row["start"]), Point(row["end"])]
    joined = linemerge([line for g, p in roads if p.get("name") == row["street"] for line in getattr(g, "geoms", [g])])
    line = min(getattr(joined, "geoms", [joined]), key=lambda g: sum(g.distance(p) for p in ends))
    if any(line.distance(p) > 3 for p in ends):
        raise ValueError(f"{row['street']} has a gap between {row['start']} and {row['end']}")
    return line if line.project(ends[0]) < line.project(ends[1]) else LineString(line.coords[::-1])


def make_room(barriers, area):
    """Take the made-up fences out of the area, where a photo shows the real one."""
    for n in range(len(barriers) - 1, -1, -1):
        kind, line = barriers[n]
        if kind in MADE_UP and area.intersects(LineString(line)):
            rest = LineString(line).difference(area)
            barriers[n:n + 1] = [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords]]
                                 for part in getattr(rest, "geoms", [rest]) if part.length > 2]


def put_up(roads, width_of, free, things, barriers):
    """Put them up where there is room. Only made-up garden fences give way, nothing else moves."""
    source = json.loads((Path(__file__).parent / "source" / "roadside.json").read_text())
    fences = STRtree([LineString(line) for _, line in barriers])
    near = STRtree([Point(t[1:3]) for t in things])

    def clear(x, y, room):
        return free(x, y) and not len(fences.query(Point(x, y), "dwithin", 1)) and not len(near.query(Point(x, y), "dwithin", room))

    for rail in source["gardens"] + source["rails"]:
        line, piece = street_of(rail, roads), []
        off = rail["side"] * (width_of(rail["street"]) / 2 + rail.get("off", 2.6))
        start, end = (line.project(Point(p)) for p in (rail["start"], rail["end"]))
        for at in [*(start + 1.5 * i for i in range(int((end - start) / 1.5) + 1)), None]:
            spot = at is not None and beside(line, at, off)
            if spot and (clear(*spot, 0.6) if "off" in rail else free(*spot, fences=False) and not len(near.query(Point(spot), "dwithin", 0.6))):
                piece.append([round(v, 1) for v in spot])
                continue
            if len(piece) > 2:  # Shorter ones would only be posts between two drives.
                if "off" not in rail:
                    make_room(barriers, LineString(piece).buffer(1.8))
                barriers.append([rail["kind"], piece])
            piece = []
    fences = STRtree([LineString(line) for _, line in barriers])
    for row in source["poles"]:
        line = street_of(row, roads)
        start, end = (line.project(Point(p)) for p in (row["start"], row["end"]))
        places = [line.project(Point(x, row["start"][1])) for x in row["at"]] if "at" in row else \
            [start + n * row["every"] for n in range(int((end - start) / row["every"]) + 1)]
        for at in places:
            spots = (beside(line, at + along, row["side"] * (width_of(row["street"]) / 2 + off))
                     for off in (3, 4, 5) for along in (0, 2, -2, 4, -4))
            if spot := next((s for s in spots if clear(*s, 1.2)), None):
                things.append(["wooden_pole", round(spot[0], 2), round(spot[1], 2)])
    new = []
    for kind, x, y in source["single"] + [[kind, *at] for kind, places in source["traffic"].items() for at in places]:
        around = sorted((math.hypot(i, j), x + i, y + j) for i in np.arange(-9, 9.1, 0.5) for j in np.arange(-9, 9.1, 0.5))
        spot = next(((a, b) for _, a, b in around if clear(a, b, 1.5) and all(math.dist((a, b), t[1:3]) > 2.5 for t in new)), None)
        if spot:
            new.append([kind, round(float(spot[0]), 2), round(float(spot[1]), 2)])
    # The island where the Bruchstraße meets the Heerener Straße
    make_room(barriers, box(*source["island"]["bare"]))
    things += source["island"]["things"]
    things += new + [["traffic_light", *light] for light in source["lights"]]
    things += [["direction_sign", *sign["at"], sign["names"]] for sign in source["signs"]]
    things.sort(key=lambda t: (t[2], t[1]))


def planted_islands():
    """The traffic islands with beds: a box around each, and from where to where its passage leads."""
    island = json.loads((Path(__file__).parent / "source" / "roadside.json").read_text())["island"]
    return [{"box": island["box"], "passage": island["passage"]}]
