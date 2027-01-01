"""Railings, guard rails, poles and yellow signs beside the streets, as street photos show them.

`source/roadside.json` holds them, read by eye: lines and poles as distances from a street, to the
right of it if `side` is 1 (seen from `start` to `end`), and single signs by their place in metres on the map.
"""

import json
from pathlib import Path

from shapely import STRtree
from shapely.geometry import LineString, Point
from shapely.ops import linemerge

from avenues import beside


def street_of(row, roads):
    """The street in the direction from `start` to `end`."""
    ends = [Point(row["start"]), Point(row["end"])]
    joined = linemerge([line for g, p in roads if p.get("name") == row["street"] for line in getattr(g, "geoms", [g])])
    line = min(getattr(joined, "geoms", [joined]), key=lambda g: sum(g.distance(p) for p in ends))
    if any(line.distance(p) > 3 for p in ends):
        raise ValueError(f"{row['street']} has a gap between {row['start']} and {row['end']}")
    return line if line.project(ends[0]) < line.project(ends[1]) else LineString(line.coords[::-1])


def put_up(roads, width_of, free, things, barriers):
    """Put them up where there is room. Nothing that is already there moves."""
    source = json.loads((Path(__file__).parent / "source" / "roadside.json").read_text())
    fences = STRtree([LineString(line) for _, line in barriers])
    near = STRtree([Point(t[1:3]) for t in things])

    def clear(x, y, room):
        return free(x, y) and not len(fences.query(Point(x, y), "dwithin", 1)) and not len(near.query(Point(x, y), "dwithin", room))

    for rail in source["rails"]:
        line, piece = street_of(rail, roads), []
        off = rail["side"] * (width_of(rail["street"]) / 2 + rail["off"])
        start, end = (line.project(Point(p)) for p in (rail["start"], rail["end"]))
        for at in [*(start + 1.5 * i for i in range(int((end - start) / 1.5) + 1)), None]:
            spot = at is not None and beside(line, at, off)
            if spot and clear(*spot, 0.6):
                piece.append([round(v, 1) for v in spot])
                continue
            if len(piece) > 2:  # Shorter ones would only be posts between two drives.
                barriers.append([rail["kind"], piece])
            piece = []
    for row in source["poles"]:
        line = street_of(row, roads)
        start, end = (line.project(Point(p)) for p in (row["start"], row["end"]))
        for n in range(int((end - start) / row["every"]) + 1):
            spots = (beside(line, start + n * row["every"] + along, row["side"] * (width_of(row["street"]) / 2 + off))
                     for off in (3, 4, 5) for along in (0, 2, -2, 4, -4))
            if spot := next((s for s in spots if clear(*s, 1.2)), None):
                things.append(["wooden_pole", round(spot[0], 2), round(spot[1], 2)])
    things += [["direction_sign", *sign["at"], sign["names"]] for sign in source["signs"]]
    things.sort(key=lambda t: (t[2], t[1]))
