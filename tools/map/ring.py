"""The ring around the old town of Unna: one-way streets, lanes, the tunnel below the town hall, and its signs.

`source/town/ring.json` holds what was read from OpenStreetMap, from the aerial images and what the owner of the
map told. All lines here are in metres of the part with the town.
"""

import json
import math
from functools import lru_cache
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point
from shapely.ops import substring

import oldtown
from area_town import BEFORE

SOURCE = Path(__file__).parent / "source" / "town" / "ring.json"
# Around a junction of large streets no lines are painted, so many metres from its middle.
JUNCTION = 13
# A crossing that is so near to a traffic light belongs to it, and is no zebra crossing.
SIGNALLED = 32
KINDS = ("turn_right", "turn_left", "no_entry", "one_way", "one_way_left")
SIDE = ("residential", "unclassified", "living_street", "tertiary")


@lru_cache
def plan():
    return json.loads(SOURCE.read_text())


def parts(geometry):
    return [g for g in getattr(geometry, "geoms", [geometry]) if g.length > 1]


def longest(geometry):
    return max(getattr(geometry, "geoms", [geometry]), key=lambda g: g.length)


@lru_cache(1)
def _covered(line):
    way, tunnel = shapely.from_wkt(line), plan()["tunnel"]
    ends = sorted(way.project(way.intersection(LineString([(x + BEFORE, 0), (x + BEFORE, 1e4)])).centroid) for x in (tunnel["from"], tunnel["to"]))
    return substring(way, *ends), ends


def covered(roads):
    """The line of the tunnel from its entrance to its exit."""
    (way,) = [g for g, p in roads if p.get("name") == plan()["tunnel"]["name"]]
    return _covered(way.wkt)[0]


def cut(roads):
    """The roads without the one in the tunnel, of which only the ramps are left; and the line of the tunnel."""
    out = []
    for g, p in roads:
        if p.get("name") != plan()["tunnel"]["name"]:
            out.append((g, p))
            continue
        line, (start, end) = _covered(g.wkt)
        out += [(substring(g, 0, start), p), (substring(g, end, g.length), p)]
    return out, line


def fence(barriers, ramps, line, half):
    """The barriers with the walls of the tunnel; none of the others crosses these or the place above the entrances."""
    new = walls(ramps, line, half)
    keep = shapely.union_all([LineString(points) for _, points in new]).buffer(0.8).union(lids(line, half))
    return [b for b in barriers if not LineString(b[1]).intersects(keep)] + new


def walls(ramps, line, half):
    """Walls beside the ramps and above both ends of the tunnel."""
    out, far = [], plan()["tunnel"]["walls"]
    lid = plan()["tunnel"]["lid"]
    for ramp, long in zip(ramps, far):
        ramp = min((ramp, ramp.reverse()), key=lambda way: line.distance(Point(way.coords[0])))
        inner = min((line, line.reverse()), key=lambda way: ramp.distance(Point(way.coords[0])))
        beside = LineString([*substring(inner, 0, lid).coords[::-1], *substring(ramp, 0, long).coords[1:]])
        sides = [longest(beside.offset_curve(way * (half + 0.5), join_style="mitre")) for way in (1, -1)]
        out += [["parapet", list(side.coords)] for side in sides]
        for at in (0, lid):  # Nobody falls down there, and nobody walks over the flowers above the entrance.
            a, b = inner.interpolate(at), inner.interpolate(at + 0.5)
            u, v = (b.x - a.x) * 2, (b.y - a.y) * 2
            out.append(["parapet", [(a.x - v * w, a.y + u * w) for w in (-half - 0.5, half + 0.5)]])
    return [[kind, [[round(x, 1), round(y, 1)] for x, y in points]] for kind, points in out]


def lids(line, half):
    """What nobody can enter above the two ends of the tunnel."""
    lid = plan()["tunnel"]["lid"]
    return shapely.union_all([part.buffer(half + 1.5, cap_style="flat") for part in (substring(line, 0, lid), substring(line, line.length - lid, line.length))])


def paved():
    return shapely.Polygon([(x + BEFORE, y) for x, y in plan()["paved"]])


def one_ways(roads):
    """The pieces that are driven from their first point to their last only."""
    known = set(plan()["one_ways"])
    return [line for g, p in roads if p["osm"] in known for line in parts(g)]


def all_one_ways(roads, tunnel, points):
    """The ring with its tunnel, and the other one-way streets of the town, each piece once."""
    out = []
    for line in [*(points(line) for line in one_ways(roads)), points(tunnel), *oldtown.one_ways(roads, points)]:
        if line not in out:
            out.append(line)
    return out


def nodes(lines):
    """Where at least three pieces of large streets meet."""
    ends = {}
    for line in lines:
        for c in (line.coords[0], line.coords[-1]):
            key = (round(c[0]), round(c[1]))
            ends[key] = ends.get(key, 0) + 1
    return [Point(k) for k, n in ends.items() if n > 2]


def lanes(roads):
    """The middle lines of large streets without the junctions: those with two lanes, and those with three."""
    large = [line for g, p in roads if p["class"] in ("primary", "secondary") for line in parts(g)]
    open_ = shapely.union_all([p.buffer(JUNCTION) for p in nodes(large)])
    three = shapely.union_all([shapely.box(a + BEFORE, b, c + BEFORE, d) for a, b, c, d in plan()["three"]])
    mine = {line.wkt for line in one_ways(roads)}
    two_, three_ = [], []
    for line in large:
        rest = line.difference(open_)
        if line.wkt in mine:
            three_ += parts(rest.intersection(three))
            rest = rest.difference(three)
        two_ += parts(rest)
    return two_, three_


def signalled(x, y, lights):
    return any(math.dist((x, y), light[:2]) < SIGNALLED for light in lights)


def signs(roads, lights, width_of):
    """One-way signs along the ring, and at its junctions which way to turn and where not to enter: [kind, x, y]."""
    ring, out = one_ways(roads), []
    known = {line.wkt for line in ring}
    others = [(line, p) for g, p in roads if p["class"] in (*SIDE, "secondary") for line in parts(g) if line.wkt not in known]
    tree = shapely.STRtree(ring)

    def put(kind, spot, room):
        if all(math.dist(spot, t[1:3]) > (room if t[0][:7] == kind[:7] else 3.5) for t in out):
            out.append([kind, round(spot[0], 2), round(spot[1], 2)])

    def right(x, y, u, v, width):
        return x - v * (width / 2 + 1.2), y + u * (width / 2 + 1.2)

    for line, p in others:
        for way in (line, LineString(line.coords[::-1])):
            end = Point(way.coords[-1])
            near = [ring[i] for i in tree.query(end, "dwithin", 0.3)]
            if not near or way.length < 15:
                continue
            a, b = way.interpolate(way.length - 9), way.interpolate(way.length - 8)
            u, v = b.x - a.x, b.y - a.y
            on = [r for r in near if r.project(end) < r.length - 1]  # where one may go on from there
            if not on:
                continue
            r = on[0]
            c = r.interpolate(r.project(end) + 6)
            x, y = c.x - end.x, c.y - end.y
            turn = (u * y - v * x) / math.hypot(x, y)
            if abs(turn) > 0.5 and p["class"] in SIDE and p.get("name") and len(near) < 3:
                # All signs are seen from the south, so for whoever drives south left is right.
                put("turn_right" if (turn > 0) != (v > 0.5) else "turn_left", right(a.x, a.y, u, v, width_of(p)), 12)
    for line in ring:
        # Against its direction nobody may enter where streets for both directions meet it.
        end = Point(line.coords[-1])
        if line.length > 12 and any(o.distance(end) < 0.3 and (p["class"] == "secondary" or signalled(end.x, end.y, lights)) for o, p in others) and len(tree.query(end, "dwithin", 0.3)) < 3:
            a, b = line.interpolate(line.length - 7), line.interpolate(line.length - 8)
            put("no_entry", right(a.x, a.y, b.x - a.x, b.y - a.y, 10), 25)
        for at in range(24, int(line.length) - 15, 12):
            a, b = line.interpolate(at), line.interpolate(at + 1)
            after = any(20 < math.dist((a.x, a.y), light[:2]) < 60 for light in lights)
            if after and not any(math.dist((a.x, a.y), light[:2]) <= 20 for light in lights):
                put("one_way" if b.x > a.x else "one_way_left", right(a.x, a.y, b.x - a.x, b.y - a.y, 10), 130)
    return out


def bollards(line, half, buildings):
    """Posts beside the tunnel on the square above it: no car gets across, and one sees where the street is below."""
    lid, out = plan()["tunnel"]["lid"], []
    taken = shapely.union_all([shapely.box(b["x"] - 2, b["y"] - 2, b["x"] + b["w"] + 2, b["y"] + b["h"] + 3) for b in buildings])
    above = substring(line, lid + 2, line.length - lid - 2)
    for way in (1, -1):
        side = longest(above.offset_curve(way * (half + 1.6), join_style="mitre"))
        for at in range(0, int(side.length) + 1, 4):
            p = side.interpolate(at)
            if not taken.contains(p):
                out.append(["bollard", round(p.x, 2), round(p.y, 2)])
    return out


def tunnel_signs(line, half):
    """The sign in front of the entrance."""
    a, b = line.coords[0], line.coords[1]
    far = math.dist(a, b)
    u, v = (b[0] - a[0]) / far, (b[1] - a[1]) / far
    return [["tunnel_sign", round(a[0] - u * 46 - v * (half + 1.5), 2), round(a[1] - v * 46 + u * (half + 1.5), 2)]]
