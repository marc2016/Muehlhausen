"""The motorway with its two rest areas, see source/restareas.json.

They are laid after both parts of the map are joined, and draw no lots, so that nothing else
moves: only what stands in their way is taken out.
"""

import json
import math
from pathlib import Path

import numpy as np
import shapely
from shapely import affinity
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

HALF = 5.75  # of a carriageway on the ground
DECK = 6.75  # of one on a viaduct, with its hard shoulder
LANE = 3.3  # half of a lane of the rest areas
BACK = 15  # metres on which a slow lane grows or ends
FRAME = (425, 2285, 1088, 2420)  # No other street is in here.
STUB = 40  # Shorter pieces are the ends of the ramps that OpenStreetMap has.


def read():
    return json.loads((Path(__file__).parent / "source" / "restareas.json").read_text())


def smooth(points, times=2):
    """The line without its corners; its ends stay."""
    at = np.array(points, float)
    for _ in range(times):
        a, b = at[:-1], at[1:]
        cut = np.empty((2 * len(a), 2))
        cut[0::2], cut[1::2] = a * 0.75 + b * 0.25, a * 0.25 + b * 0.75
        at = np.vstack([at[:1], cut[1:-1], at[-1:]])
    return [tuple(p) for p in at]


def rounded(line, digits=1):
    return [[round(float(x), digits), round(float(y), digits)] for x, y in line]


def without_stubs(lines):
    return [(half, line) for half, line in lines if LineString(line).length > STUB]


def carriageways(world):
    """Both carriageways over the whole map, each in the direction in which it is driven."""
    pieces = [line for _, line in without_stubs(world["motorway"])] + [line for pair in world["viaducts"] for line in pair]
    out = []
    while pieces:
        way = [list(p) for p in pieces.pop(0)]
        while True:
            near = [(math.dist(way[a], line[b]), i, a, b) for i, line in enumerate(pieces) for a in (0, -1) for b in (0, -1)]
            far, i, a, b = min(near, default=(99, 0, 0, 0))
            if far > 1:
                break
            line = pieces.pop(i)
            line = line if (a == 0) == (b == -1) else line[::-1]
            way = line[:-1] + way if a == 0 else way + line[1:]
        out.append(way if way[0][0] < way[-1][0] else way[::-1])
    north, south = sorted(out, key=lambda way: LineString(way).interpolate(0.5, normalized=True).y)
    return {"north": rounded(north[::-1]), "south": rounded(south)}


def slow_lanes(plan, ways):
    """The lanes beside the carriageways on which one slows down or speeds up: areas and dashed lines."""
    areas, lines = [], []
    for side, runs in plan["slow"].items():
        way = LineString(ways[side])
        for x0, x1 in runs:
            a, b = (way.project(way.intersection(LineString([(x, 0), (x, 3000)]))) for x in (x0, x1))
            at = np.linspace(a, b, max(2, int((b - a) / 4)))

            def offset(s, by):
                p, q = way.interpolate(s - 0.5), way.interpolate(s + 0.5)
                u, v = (q.x - p.x), (q.y - p.y)
                long = math.hypot(u, v)
                # The slow lane is on the right-hand side.
                return (p.x + q.x) / 2 - v / long * by, (p.y + q.y) / 2 + u / long * by

            rest = at[-1] if x1 in (846, 622) else at[0]
            outer = [HALF + plan["wide"] * min(1, (abs(s - (at[0] if rest == at[-1] else at[-1])) + 4) / BACK) for s in at]
            outside = [offset(s, by) for s, by in zip(at, outer)]
            areas.append(Polygon([offset(s, 4) for s in at] + outside[::-1]))
            lines.append(([offset(s, 5.4) for s in at], 0.2, 4))
            lines.append(([offset(s, by - 0.65) for s, by in zip(at, outer)], 0.1, 0))
    return areas, lines


def way_through(area, x, y):
    """How a car drives from the slow lane to the parking place at (x, y) and on."""
    lane, loop = LineString(smooth(area["lane"])), LineString(smooth(area["loop"]))
    ahead = -1 if area["side"] == "north" else 1
    bay = LineString([(x - 30 * ahead, y - 30 * ahead), (x + 30 * ahead, y + 30 * ahead)])
    a, b = lane.project(lane.intersection(bay)), loop.project(loop.intersection(bay))
    first = smooth(area["in"]) + [lane.interpolate(s).coords[0] for s in np.arange(4, a - 6, 4)]
    p, q = lane.interpolate(a), loop.interpolate(b)
    turn = [lane.interpolate(a - 6).coords[0], (p.x, p.y), (x, y)]
    on = [(x, y), (q.x, q.y), loop.interpolate(b + 7).coords[0]]
    last = [loop.interpolate(s).coords[0] for s in np.arange(b + 10, loop.length - 1, 4)] + smooth(area["out"])
    if area["side"] == "south":  # There the loop ends a little behind the beginning of the way out.
        last = [loop.interpolate(s).coords[0] for s in np.arange(b + 10, loop.length - 3, 4)] + [p for p in smooth(area["out"]) if p[0] > 841]
    return [rounded(first[:-1] + smooth(turn, 3)), rounded(smooth(on, 3) + last)]


def lean(row):
    """The slanting lines of a row of parking places."""
    y0, y1 = row["y"]
    half = (y1 - y0) / 2
    count = round((row["to"] - row["from"]) / row["step"])
    return [[(x - half, y0), (x + half, y1)] for x in (row["from"] + i * row["step"] for i in range(count + 1))]


def stripes(x0, y0, x1, y1, half):
    """Slanting bars of an area that nobody drives on, from one end to the other."""
    long = math.hypot(x1 - x0, y1 - y0)
    u, v = (x1 - x0) / long, (y1 - y0) / long
    out = []
    for s in np.arange(1, long, 2.6):
        x, y, wide = x0 + u * s, y0 + v * s, half * (0.35 + 0.65 * s / long)
        out.append([(x + v * wide - u * wide, y - u * wide - v * wide), (x - v * wide + u * wide, y + u * wide + v * wide)])
    return out


def paint(image, shapes, scale, value):
    d = ImageDraw.Draw(image)
    for shape in shapes:
        for p in getattr(shape, "geoms", [shape]):
            d.polygon([(x * scale - 0.5, y * scale - 0.5) for x, y in p.exterior.coords], fill=value)


def build(world, land, names, edges, slabs, edge_field):
    """Lays both rest areas; the rasters begin at x = 0, `land` with two pixels per metre."""
    plan = read()
    ways = carriageways(world)
    x0, y0, x1, y1 = FRAME
    frame = shapely.box(*FRAME)

    def inside(line):
        return LineString(line).intersects(frame)

    def stub(line):
        return inside(line) and LineString(line).length < STUB

    world["motorway"] = [[half, line] for half, line in world["motorway"] if not stub(line)]
    world["mainRoads"] = [line for line in world["mainRoads"] if not stub(line)]
    slow, lines = slow_lanes(plan, ways)
    lanes = unary_union([LineString(smooth(a[key])).buffer(LANE) for a in plan["areas"] for key in ("in", "lane", "loop", "out")])
    gores = [Polygon(g) for a in plan["areas"] for g in a["gores"]]
    roads = unary_union([LineString(way).buffer(HALF) for way in ways.values()])
    asphalt = unary_union([lanes, *gores, *slow])
    # Chinks between them would be tufts of grass on the street.
    verge = Polygon(ways["north"] + ways["south"]).difference(roads)
    asphalt = unary_union([roads, asphalt]).buffer(0.7).buffer(-0.7).difference(verge)
    concrete = [Polygon(p) for a in plan["areas"] for p in a["slabs"]]
    paved = unary_union([asphalt, *concrete])

    here = np.s_[y0:y1, x0:x1]
    edges[..., 1][here] = field_of(asphalt)
    edges[..., 2][here] = np.where(land_mask(paved.buffer(0.5), edges.shape)[here], 255, edges[..., 2][here])
    slabs[here] = 255
    spots = [b for a in plan["areas"] for b in [a["building"]]]
    apron = [shapely.box(b["x"] - 1, b["y"] + b["h"] - 1, b["x"] + b["w"] + 1, b["y"] + b["h"] + 2) for b in spots]
    slabs[here] = np.minimum(slabs, edge_field([(a, 0) for a in apron]))[here]
    image = Image.fromarray(land)
    grass = Image.new("L", image.size, 0)
    paint(grass, [Polygon(p) for p in plan["clear"]], 2, 1)
    land[np.array(grass) > 0] = names.index("grass")
    image = Image.fromarray(land)
    paint(image, concrete, 2, names.index("concrete"))
    land[:] = np.array(image)

    for b in spots:
        [house] = [h for h in world["buildings"] if [h["x"], h["y"]] == b["at"]]
        for key in ("wing", "back", "solar", "door", "doors"):
            house.pop(key, None)
        house.update({k: v for k, v in b.items() if k != "at"}, look="toilets", floors=1, shape="flat", wall="weiss", roof="hell")

    clear = unary_union([paved.buffer(1.6), *[Polygon(p) for p in plan["clear"]], *[a.buffer(1) for a in apron]])
    # A tree close to the south of a lane would hide it.
    low = unary_union([affinity.translate(paved.intersection(shapely.box(600, 2300, 900, 2420)), 0, d) for d in (2, 4, 6)])
    woods = unary_union([clear, low])
    world["things"] = [t for t in world["things"] if not (x0 < t[1] < x1 and y0 < t[2] < y1)
                       or not (woods if t[0] in ("tree", "spruce", "blossom", "bush") else clear).contains(Point(t[1], t[2]))]
    world["things"] += plan["things"]
    world["things"].sort(key=lambda t: (t[2], t[1]))

    world["barriers"] = [b for b in world["barriers"] if b[0] != "guard_rail" or not (inside(b[1]) and min(x for x, _ in b[1]) > 424)]
    world["barriers"] += [["guard_rail", line] for line in rails(roads, slow, gores, lanes, ways)]
    world["barriers"].append(["noise", beads(plan["noise"])])

    marks = [[*a, *b, half, dash] for line, half, dash in lines for a, b in zip(line, line[1:])]
    for a in plan["areas"]:
        rows = lean(a["bays"]) + lean(a["small"]) + [s for h in a["hatched"] for s in stripes(*h)]
        marks += [[*p, *q, 0.1, 0] for p, q in rows]
        x, y, u, v = a["walk"]
        marks += [[x - 1.5, y + d, x + 1.5, y + d, 0.25, 0] for d in np.arange(-2.5, 3, 1)]
    world["marks"] += [[round(float(v), 2) for v in m] for m in [m for m in marks if not m[5]] + dashes(marks)]
    world["highway"] = {
        "ways": [ways["north"], ways["south"]],
        "closed": [[round(plan["wide"] / 2, 2), rounded(middle(p))] for p in slow],
        "cars": plan["cars"],
        "rests": [{"stops": [way_through(a, *stop) for stop in a["stops"]], "parked": a["parked"]} for a in plan["areas"]],
    }


def dashes(marks):
    """The dashed lines as single dashes: six metres, and as many without."""
    out, along = [], 0
    for x0, y0, x1, y1, half, dash in marks:
        if not dash:
            continue
        long = math.hypot(x1 - x0, y1 - y0)
        s = 0
        while s < long:
            step = min(long - s, dash - along % dash)
            if int(along // dash) % 2 == 0:
                a, b = s / long, (s + step) / long
                out.append([x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, half, 0])
            s += step + 1e-6
            along += step + 1e-6
    return out


def middle(area):
    """The line in the middle of a slow lane, whose corners go along one side and back on the other."""
    at = list(area.exterior.coords)[:-1]
    n = len(at) // 2
    return [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0) for a, b in zip(at[:n], at[:n - 1:-1])][::4] + [((at[n - 1][0] + at[n][0]) / 2, (at[n - 1][1] + at[n][1]) / 2)]


def field_of(shape):
    """As `edge_field` for the frame, but exact: long edges that are nearly level would get steps there."""
    x0, y0, x1, y1 = FRAME
    x, y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    at = shapely.points(x, y)
    shapely.prepare(shape)
    far = shapely.distance(shape.boundary, at) * np.where(shapely.contains(shape, at), -1, 1)
    return np.clip(np.round(far * 20) + 128, 0, 255).astype(np.uint8)


def land_mask(shape, size):
    image = Image.new("1", (size[1], size[0]))
    paint(image, [shape] if shape.geom_type == "Polygon" else list(shape.geoms), 1, 1)
    return np.array(image)


def beads(line):
    """The line with a point every metre and a half, as the other fences have."""
    line = LineString(line)
    n = max(1, round(line.length / 1.5))
    return rounded(line.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1))


def rails(roads, slow, gores, lanes, ways):
    """Steel rails beside the carriageways, open where the ramps are, and one between them."""
    window = shapely.box(428, 2285, 1084, 2420)
    around = unary_union([roads, *slow, *gores]).buffer(1.3, join_style="mitre").buffer(2).buffer(-2)
    out = []
    for p in getattr(around, "geoms", [around]):
        for ring in (p.exterior, *p.interiors):
            left = ring.intersection(window).difference(lanes.buffer(0.8))
            left = shapely.line_merge(left) if left.geom_type == "MultiLineString" else left
            out += [beads(part.coords) for part in getattr(left, "geoms", [left]) if part.length > 4]
    a, b = LineString(ways["north"]), LineString(ways["south"])
    between = []
    for x in range(430, 1084, 6):
        up = LineString([(x, 2200), (x, 2560)])
        between.append((x, (a.intersection(up).y + b.intersection(up).y) / 2))
    # The ring of both carriageways has the gap between them as a hole; one rail is enough there.
    strip = Polygon([(x, y - 2.5) for x, y in between] + [(x, y + 2.5) for x, y in between[::-1]])
    return [line for line in out if not strip.contains(LineString(line).interpolate(0.5, normalized=True))] + [beads(between)]
