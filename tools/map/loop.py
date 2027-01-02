"""The railway loops around the villages, drawn by hand in source/loop.json.

It is laid after everything else stands on the map, and draws no lots, so that nothing else moves:
what stands in its way is taken out.
"""

import json
import math
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, Point
from shapely.ops import linemerge, substring

PLANTS = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "thuja", "bush")
STEP = 6  # metres between two points of a bend
SEAM = 20  # Both parts of the map draw a track so far beyond the seam between them.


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


def plan():
    return json.loads((Path(__file__).parent / "source" / "loop.json").read_text())


def cross(a, b):
    """Where two straight lines meet, each given by two of its points."""
    (ax, ay), (bx, by) = a
    (cx, cy), (dx, dy) = b
    part = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / ((bx - ax) * (dy - cy) - (by - ay) * (dx - cx))
    return ax + part * (bx - ax), ay + part * (by - ay)


def piece(track, x):
    """The straight piece of a track at x, in the direction of the track."""
    return next(p for p in zip(track, track[1:]) if min(p[0][0], p[1][0]) <= x <= max(p[0][0], p[1][0]))


def curve(legs, radii):
    """A track along straight legs, with a bend of its radius from each to the next."""
    corners = [cross(a, b) for a, b in zip(legs, legs[1:])]
    around = [legs[0][0], *corners, legs[-1][1]]
    new = []
    for a, (x, y), r, c in zip(around, corners, radii, around[2:]):
        run = bend(a, (x, y), c, r)
        assert not new or math.dist(new[-1], (x, y)) > math.dist(run[0], (x, y)), f"The bend at {x}, {y} leaves no room for the one before."
        new += run
    # A bend is even, so simplify often finds two points equally far off. The last digits, which
    # depend on the processor, must not decide between them.
    new = np.round(new, 6)
    return [[round(float(x), 2), round(float(y), 2)] for x, y in LineString(new).simplify(0.03).coords]


def beside(points, radii, by):
    """The legs between the corners and the radii of their bends, for a track so far to the right."""
    legs, sharp = [], []
    for (ax, ay), (bx, by_) in zip(points, points[1:]):
        long = math.dist((ax, ay), (bx, by_))
        u, v = (bx - ax) / long * by, (by_ - ay) / long * by
        legs.append(((ax - v, ay + u), (bx - v, by_ + u)))
    for a, b, c, r in zip(points, points[1:], points[2:], radii):
        right = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0
        sharp.append(r - by if right else r + by)
    return legs, sharp


def lay(north, south):
    """The new tracks around Mühlhausen, all clockwise.

    The first is the single one in the west of the village. The other two come from the line to Hamm
    and run side by side through the station in the north and down in the east: the inner one to the
    northern track of the main line, the outer one to the southern one. `north` and `south` are these.
    """
    p = plan()
    link, corners, east = p["link"], p["corners"], p["east"]
    # The first corner lies on the line to Hamm, in the other part of the map; only its height counts here.
    points = [[link[0][0], link[0][1]], *link[1:], *corners, [east["x"], 0, east["radius"]]]
    points[-1][1] = piece(south, east["on"])[0][1]
    radii = [c[2] for c in points[1:-1]]
    outer, inner = beside([c[:2] for c in points], radii, 0), beside([c[:2] for c in points], radii, p["apart"])
    tracks = []
    for (legs, sharp), line, r in ((inner, north, east["radius"] - p["apart"]), (outer, south, east["radius"])):
        a, b = sorted(piece(line, east["on"]), reverse=True)
        # It begins beyond the seam, where the other part has the same straight leg.
        tracks.append([[-SEAM, round(legs[0][0][1], 2)], *curve([*legs, (a, b)], [*sharp, r])])
    west = p["west"]
    around = [[west["x"], 0], *p["around"]]
    legs = [((ax, ay), (bx, by)) for (ax, ay, *_), (bx, by, *_) in zip(around, around[1:])]
    a, b = sorted(piece(north, west["on"]), reverse=True)
    # It ends on the inner track, on the straight leg to the station.
    station = inner[0][len(link) - 1]
    single = curve([(a, b), *legs, station], [west["radius"], *(c[2] for c in p["around"])])
    return single, *tracks


def lay_west(north, south, down, up, by):
    """The line to Hamm, led to the main line in a wide bend, and the beginning of its link to the station in the north.

    `down` is its western track, from Hamm, and `up` the eastern one, to Hamm. Returns both with the
    bend, and the two tracks of the link, clockwise. `by` is what the origin lies further left.
    """
    p = plan()
    turn = p["turn"]
    move = [(x + by, y) for x, y, _ in p["link"]]
    legs, sharp = beside(move, [p["link"][1][2]], 0)
    near, more = beside(move, [p["link"][1][2]], p["apart"])

    def ends(track, main):
        return piece(track, turn["at"] + by), piece(main, turn["on"] + by)

    (a, b), (c, d) = ends(up, north)
    inner = curve([sorted((c, d), reverse=True), sorted((a, b))], [turn["radius"]])
    (a, b), (c, d) = ends(down, south)
    # Its bend has the same middle as the inner one, so it is wider by what lies between the tracks.
    outer = curve([sorted((a, b), reverse=True), sorted((c, d))], [turn["radius"] + turn["apart"]])
    going_up = inner + [q for q in (up if up[0][0] < up[-1][0] else up[::-1]) if q[0] > inner[-1][0]]
    going_down = [q for q in (down if down[0][0] > down[-1][0] else down[::-1]) if q[0] > outer[0][0]] + outer
    first = p["link"][0]
    links = []
    for line, (way, _), r in ((going_up, (near, more), first[2] - p["apart"]), (going_down[::-1], (legs, sharp), first[2])):
        a, b = sorted(piece(line, p["leaves"] + by))
        new = curve([(a, b), way[0]], [r])
        links.append([*new, [by + SEAM, round(way[0][1][1], 2)]])
    return going_down, going_up, *links


def part(line, a, b):
    """The points of a line from one place on it to another, both included, in the direction from a to b."""
    whole = LineString(line)
    s, t = (whole.project(Point(q)) for q in (a, b))
    cut = substring(whole, s, t)
    return [[round(x, 2), round(y, 2)] for x, y in cut.coords]


def ways(rails, single, inner, outer, down, up):
    """The closed loops, and the ways of trains that turn off between the main line and the line to Hamm.

    The loops are the small one around Mühlhausen, and the large one by way of Uelzen, clockwise and the other way.
    """
    north, south = rails[:2]  # to the west, to the east

    def closed(*parts):
        line = [q for p in parts for q in p]
        return [q for i, q in enumerate(line) if math.dist(q, line[i - 1]) > 0.5]

    small = closed(single, part(inner, single[-1], inner[-1]), part(north, inner[-1], single[0]))
    large = closed(part(up, up[0], inner[0]), inner, part(north, inner[-1], up[0]))
    other = closed(outer[::-1], part(down, outer[0], down[-1]), part(south, down[-1], outer[-1]))
    return [small, large, other], [closed([down[0]], down, part(south, down[-1], south[-1])), closed([north[0]], part(north, north[0], up[0]), up)]


def switch(a, b, start, end):
    """A track that leads from one of two tracks side by side to the other, between two places along x."""
    def at(line, x):
        (ax, ay), (bx, by) = piece(line, x)
        return ay + (x - ax) * (by - ay) / (bx - ax)

    count = math.ceil(abs(end - start) / 4)
    out = []
    for t in np.arange(count + 1) / count:
        x, over = start + (end - start) * t, t * t * (3 - 2 * t)
        out.append([round(float(x), 2), round(float(at(a, x) * (1 - over) + at(b, x) * over), 2)])
    return out


def shuttle(north, south):
    """The way of the train between Unna and Mühlhausen: to the east, and back to the west. Returns it with its two switches.

    At both ends it stands on the southern track, turns round and goes back the other way. So it leaves
    Mühlhausen over a switch to the northern track, and another one leads it back before Unna.
    """
    p = plan()["shuttle"]
    (west, east), (out, over), (back, home) = p["ends"], *p["switches"]
    first, last = switch(south, north, out, over), switch(north, south, back, home)

    def place(line, x):
        return LineString(line).intersection(LineString([(x, 0), (x, 1e4)])).coords[0]

    way = [part(south, place(south, east), first[0]), first, part(north, first[-1], last[0]), last, part(south, last[-1], place(south, west))]
    line = [q for run in way for q in run]
    return [part(south, place(south, west), place(south, east)), [q for i, q in enumerate(line) if not i or math.dist(q, line[i - 1]) > 0.1]], [first, last]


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


def uncover(places, things):
    """Fells what would hide a gate or a wall at these places from the player: plants right in front of it."""
    things[:] = [t for t in things if t[0] not in PLANTS or
                 not any(abs(t[1] - x) < 4 and -1 < t[2] - y < 8 for x, y in places)]


TALL = 5.6  # So many metres the picture of a gate reaches up from the foot of its post.


def between(one, other):
    """The middle between two tracks that run side by side."""
    one, other = LineString(one), LineString(other)
    spots = [one.interpolate(d) for d in range(0, int(one.length), 5)]
    return [((q.x + o.x) / 2, (q.y + o.y) / 2) for q in spots for o in [other.interpolate(other.project(q))]]


def gates_of(new, streets, beside=0):
    """Gates where the new track crosses the streets, given with their width, as the renderer wants them.

    Each is the post, the way of its arm (1 east, -1 west, 2 south), the length and the middle of the crossing.
    With two tracks, `new` is the middle between them and `beside` is how far they are from it.
    """
    line, out = LineString(new), []
    parts = [(part, width) for street, width in streets for part in getattr(street, "geoms", [street])]
    for part, width in parts:
        cross = line.intersection(part)
        for q in getattr(cross, "geoms", [cross]):
            if q.is_empty:
                continue
            # A junction near the railway ends a line in the data, but not the street.
            whole = linemerge([p for p, w in parts if w == width and p.distance(q) < 60])
            way = min(getattr(whole, "geoms", [whole]), key=q.distance)
            at, area = way.project(q), way.buffer(width / 2)
            a, b = way.interpolate(max(0, at - 6)), way.interpolate(at + 6)
            steep = abs(b.y - a.y) > abs(b.x - a.x)
            on = 1 if (b.y > a.y if steep else b.x > a.x) else -1
            for side in (-1, 1):  # first the gate in the north or in the west
                for far in np.arange(4, 40, 0.25):
                    p = way.interpolate(min(way.length, max(0, at + on * side * far)))
                    if steep:  # Half gates, each on the right-hand side of the street
                        x0, x1 = across(area, p, False)
                        x, y, turn, long = x0 - 1 if side < 0 else x1 + 1, p.y, -side, (x1 - x0) / 2 + 0.8
                        ground = Point(x, y)
                    else:  # The street runs from west to east: gates from its northern side over both lanes
                        y0, y1 = across(area, p, True)
                        x, y, turn, long = p.x, y0 - 1, 2, y1 - y0 + 2
                        ground = LineString([(x, y), (x, y1)])
                    # Clear of the trains, and nowhere drawn over the rails.
                    if line.distance(ground) >= 3.5 + beside and line.distance(LineString([(x, y), (x, y - TALL)])) >= 1.5 + beside:
                        break
                out.append([x, y, turn, long, q.x, q.y])
    return [[round(float(n), 2) for n in gate] for gate in out]


def across(area, p, upright):
    """Where a street begins and ends on the line through a point of it, upright or level."""
    ends = [(p.x, p.y - 30), (p.x, p.y + 30)] if upright else [(p.x - 30, p.y), (p.x + 30, p.y)]
    cut = area.intersection(LineString(ends))
    x0, y0, x1, y1 = min(getattr(cut, "geoms", [cut]), key=p.distance).bounds
    return (y0, y1) if upright else (x0, x1)
