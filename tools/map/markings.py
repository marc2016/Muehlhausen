"""Asphalt pavements and the white lines on the streets, as street photos show them.

`source/markings.json` holds what was read by eye. The broken lines where a side street joins a
through road come from the roads themselves. Every line is [x0, y0, x1, y1, half its width, dash]
in metres; with a dash above zero it is broken, with gaps half as long.
"""

import json
import math
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point
from shapely.ops import substring

from avenues import beside
from roadside import street_of

THROUGH = ("tertiary", "secondary", "primary")
SIDE = ("residential", "living_street", "unclassified")
BAY = 2  # metres from the kerb to the line of a parking bay


def read():
    return json.loads((Path(__file__).parent / "source" / "markings.json").read_text())


def parts(geometry):
    return [g for g in getattr(geometry, "geoms", [geometry]) if g.length > 1]


def points(line):
    return [[round(x, 1), round(y, 1)] for x, y, *_ in line.coords]


def tarred(roads, widths, walk):
    """The streets with pavements of asphalt: [metres from the middle to the outer edge, line]."""
    out = []
    for row in read()["tarred"]:
        for g, p in roads:
            if p.get("name") != row["street"] or not widths[p["class"]][2]:
                continue
            g = shapely.clip_by_rect(g, -1e5, -1e5, 1e5, row.get("until", 1e5))
            out += [[round(widths[p["class"]][1] / 2 + walk + 0.4, 1), points(line)] for line in parts(g)]
    return out


def unlined(through):
    """The through roads without the pieces that have no line in the middle."""
    bare = shapely.union_all([shapely.box(*box) for box in read()["unlined"]])
    return [points(part) for line in through for part in parts(LineString(line).difference(bare))]


def one_ways(roads):
    """Streets that are driven in one direction only, from their first point to their last."""
    known = {tuple(p) for g, _ in roads for line in parts(g) for p in points(line)}
    out = read()["oneWays"]
    assert all(tuple(p) in known for line in out for p in line), "a one-way street has to follow the corners of the streets"
    return out


def mouths(roads, widths):
    """A broken line where a side street meets a through road."""
    main = [(g, widths[p["class"]][1] / 2) for g, p in roads if p["class"] in THROUGH]
    tree, out = shapely.STRtree([g for g, _ in main]), []
    for g, p in roads:
        if p["class"] not in SIDE or not p.get("name"):
            continue
        for line in parts(g):
            for way in (line, LineString(line.coords[::-1])):
                start = Point(way.coords[0])
                hits = tree.query(start, "dwithin", 0.5)
                if not len(hits) or way.length < 12:
                    continue
                road, half = max((main[i] for i in hits), key=lambda m: m[1])
                at = next((d / 4 for d in range(4, 60) if road.distance(way.interpolate(d / 4)) >= half - 0.3), None)
                if at is None:
                    continue
                q, near = way.interpolate(at), road.project(way.interpolate(at))
                a, b = road.interpolate(max(0, near - 1)), road.interpolate(min(road.length, near + 1))
                u, v = (b.x - a.x) / a.distance(b), (b.y - a.y) / a.distance(b)
                c = way.interpolate(at + 2)
                across = abs((c.x - q.x) * v - (c.y - q.y) * u) / q.distance(c)
                long = widths[p["class"]][1] / 2 / max(across, 0.6) - 0.3
                out.append([q.x - u * long, q.y - v * long, q.x + u * long, q.y + v * long, 0.2, 1])
    return out


def marks(roads, widths, width_of, by_eye=True):
    """All lines of a part of the map; what was read by eye lies in Mühlhausen only."""
    source = read()
    if not by_eye:
        return [[round(v, 2) for v in line] for line in mouths(roads, widths)]
    out = [m for m in mouths(roads, widths) if all(math.dist(m[:2], c[:2]) > 15 for c in source["circles"])]

    def piece(row):
        line = street_of(row, roads)
        cut = substring(line, line.project(Point(row["start"])), line.project(Point(row["end"])))
        kerb = width_of(row["street"]) / 2 - 0.3
        return cut, lambda at, off: beside(cut, at, row["side"] * (kerb - off))

    for row in source["bays"]:
        cut, at = piece(row)
        for end, inward in ((0, 3), (cut.length, -3)):
            out.append([*at(end, 0), *at(end, BAY), 0.1, 0])
            out.append([*at(end, BAY), *at(end + inward, BAY), 0.1, 0])
    for row in source["hatched"]:
        cut, at = piece(row)
        out.append([*at(0, 0.1), *at(2, BAY), 0.1, 0])
        out.append([*at(2, BAY), *at(cut.length, BAY), 0.1, 0])
        out += [[*at(d + 1.2, 0), *at(d, BAY - 0.1), 0.15, 0] for d in range(2, int(cut.length), 2)]
    for x, y, r in source["circles"]:
        for n in range(12):
            a, b = 2 * math.pi * n / 12, 2 * math.pi * (n + 0.6) / 12
            out.append([x + r * math.cos(a), y + r * math.sin(a), x + r * math.cos(b), y + r * math.sin(b), 0.15, 0])
    return [[round(v, 2) for v in line] for line in out]
