"""Turn the OpenStreetMap data in tools/map/source/ into the map of the game.

Positions are in metres from the top left corner. The result is written to
frontend/public/map/ and is the same on every run:

- land.png: what covers the ground, one pixel for half a metre, as a number from LAND
- edges.png: distance to the edge of water (red), asphalt (green) and dirt road (blue),
  one pixel per metre: 128 is the edge, 20 steps are a metre, smaller is inside
- height.png: height of the ground, see write_heights
- walks.png: the same for pavements and slab paths
- world.json: streets, rails, buildings, trees and everything else that stands around

    python3 tools/map/build_map.py
"""

import heapq
import importlib.util
import json
import math
import multiprocessing
import random
import sys
from collections import Counter, deque
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely import affinity
from shapely.geometry import LineString, Point, shape
from shapely.ops import substring, unary_union

import area_town as town
import area_west as west
import bus_station
import centre
import cow_hall
import estate
import firehouse
import henhouse
import kindergarten
import machine_shed
import mall
import market
import oldtown
import openings
import parks
import playground
import railway
import restareas
import ring
import school
import sports
from area import BEFORE, HEIGHT, HOME, OLD_EAST, PART, SOURCE, VILLAGE, WIDTH, to_tiles
from avenues import line_up
from markings import marks, one_ways, tarred, unlined
from roadside import MADE_UP, planted_islands, put_up
from closures import close
from halls import aprons, raise_halls
from join import join
from kerbside import off_the_pavement
from loop import between, clear, gates_of, lay, lay_west, shuttle, uncover, ways
from signs import PARKED, to_the_roadside, unlit

UELZEN, TOWN = PART == "west", PART == "town"
NAME = {"home": "Mühlhausen", "west": "Uelzen", "town": "Unna"}[PART]
OVERLAP = west.OVERLAP  # The parts in the west reach so far into the next one.

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "frontend" / "public" / "map"

GROUND = ["grass", "lawn", "meadow", "forest", "wheat", "maize", "beet", "furrow", "soil", "yard", "pitch", "sand",
          "gravel", "water", "path", "track", "sidewalk", "planks", "paving", "asphalt", "main_road", "concrete"]
G = {name: i for i, name in enumerate(GROUND)}
LAND = ["grass", "meadow", "forest", "wheat", "maize", "beet", "furrow", "yard", "pitch", "sand", "gravel", "concrete", "soil", "paving", "forecourt", "barn", "cobbles"]
CROPS = ["", "wheat", "maize", "beet", "furrow"]  # numbers in source/fields.png
GREEN = {G[n] for n in ("grass", "lawn", "meadow", "forest")}
ROAD = {G[n] for n in ("track", "paving", "asphalt", "main_road")}
PAVED = {"pedestrian", "living_street", "unclassified", "residential", "tertiary", "secondary", "primary", "trunk", "service"}
FOOT = {"steps", "path", "footway", "cycleway", "unknown"}


def surface_of(p):
    """asphalt, slabs or dirt"""
    hard = p.get("surface") in ("paved", "paving_stones")
    if p["class"] in PAVED | {"motorway"} or p["class"] in ("track", "lane") and hard:
        return "asphalt"
    if p["class"] in ("plaza", "alley"):
        return "plaza"
    return "slabs" if p["class"] in FOOT and hard else "dirt"


# Class of road: ground, width in tiles, pavement beside it inside the village. The streets
# are a little wider than in reality, so that two cars can pass each other.
ROADS = {
    "steps": ("path", 2, False), "path": ("path", 2, False), "footway": ("path", 2, False),
    "cycleway": ("path", 3, False), "pedestrian": ("asphalt", 4, False), "unknown": ("path", 2, False),
    "track": ("track", 4.5, False), "lane": ("track", 3, False), "service": ("asphalt", 5, False), "living_street": ("asphalt", 7, False),
    "unclassified": ("asphalt", 7, False), "residential": ("asphalt", 8, True), "tertiary": ("asphalt", 9.5, True),
    "secondary": ("main_road", 10, True), "primary": ("main_road", 11, False),
    "trunk": ("main_road", 11, False), "motorway": ("main_road", 11.5, False),
    "plaza": ("paving", 5, False), "alley": ("paving", 2.5, False),  # Streets and ways in the old town, which lie in its paving
}
EDGE = VILLAGE - 60  # South of this, factories stand on asphalt and lawn instead of gravel.
WALK = 1.9  # width of the pavement
EAVES = 0.6  # So far a roof reaches over the walls at both sides, as it is drawn.
STEP = 3  # So many metres a house steps back at most, to leave the pavement free.
LOW = 50  # metres above the sea, the zero of source/height.png
# Hills with a name, and about where they are. The Mühlhauser Berg rises east of the street of that name.
HILLS = [("Mühlhauser Berg", 1250, 680)] if HOME else []
SHOP = (658.7, 592.9)  # Bruchstraße 1, where the village shop is
PIZZERIA = (341, 919)  # the grey house at the Denkmal, where the owner wants the pizzeria
BREWERY = (721.5, 625.5)  # the timbered barn near the spring at the Mühlbach
PUB = (737, 948)  # the timbered barn at Mühlhausener Dorfstraße, which faces the street
BAKERY = (-237, 914)  # Uelzener Dorfstraße 36, counted from the corner of Mühlhausen
# The Greek restaurant of Uelzen
TAVERNA = (-148, 877)
SHOP_PATH = [(663, 607.5), (668.5, 609), (673.5, 606), (673.5, 594.5)]  # around the neighbour's house to the street
TRAFFIC_SIGNS = ("give_way", "priority", "zone30", "living_street", "crossing", "parking_sign")
# Turning circles as the aerial images show them: the middle, the radius of the middle of the lane
# and the ends of the loop in the data that they replace. The island is what the lane leaves free.
CIRCLES = [((874.4, 1356.0), 7.6, (861.6, 1364.1), (875.8, 1348.7))] if HOME else []
# Ways that the aerial images show otherwise than the data: another class, only up to this x counted
# from the corner of Mühlhausen, and so many metres further north.
SEEN_FROM_ABOVE = {
    "w25009301@15": {"class": "track"},  # It is as wide as the track that it goes on from, at the Twiete.
    "w26244818@19": {"class": "lane", "until": 51, "north": 0.8},  # Between it and the street lies a strip of grass.
}
STREAM = {"stream": 1.3, "ditch": 0.8, "drain": 0.8}


def as_seen(g, p):
    """A way as the aerial images show it, in one or two parts."""
    seen = SEEN_FROM_ABOVE.get(p["osm"])
    if not seen:
        return [(g, p)]
    there = {**p, "class": seen["class"]}
    if "until" not in seen:
        return [(g, there)]
    coords = [c[:2] for c in g.coords]
    if coords[0][0] > coords[-1][0]:
        coords.reverse()
    x = seen["until"] + BEFORE
    cut = next(i for i, c in enumerate(coords) if c[0] > x)
    return [(LineString([(u, v - seen["north"]) for u, v in coords[:cut]] + [coords[cut]]), there), (LineString(coords[cut:]), p)]


@lru_cache
def ways_by_hand():
    """Ways that the map adds to OpenStreetMap, and those that it leaves out."""
    return json.loads((HERE / "source" / "ways.json").read_text())


def load(kind):
    data = json.loads((HERE / SOURCE / f"{kind}.geojson").read_text())
    out = [(shapely.transform(shape(f["geometry"]), to_tiles), f["properties"]) for f in data["features"]]
    if kind == "segment":
        out = [way for g, p in out for way in as_seen(g, p)]
    if kind == "segment" and TOWN:
        # These are names of ways in and out of a car park.
        out = [(g, {**p, "name": None} if "fahrt" in (p.get("name") or "") else p) for g, p in out]
        out = [(g, oldtown.corrected(p)) for g, p in out]
        calm = {"pedestrian": "plaza", "living_street": "plaza", "service": "alley", **dict.fromkeys(FOOT, "alley")}
        out = [(g, {**p, "class": calm.get(p["class"], p["class"])} if p["subtype"] == "road" and oldtown.wall().contains(g.centroid) else p) for g, p in out]
    if kind == "infrastructure" and TOWN:
        out = oldtown.stops(out)
    if kind == "building" and TOWN:
        out = [(g, p) for g, p in out if p["osm"] not in oldtown.plan()["left_out"]]
    if kind == "water" and UELZEN:
        pond = uelzen()["pond"]
        out = [(shapely.Polygon(pond["water"]) if p["osm"] == pond["osm"] else g, p) for g, p in out]
    if kind == "water":  # A pipe takes the water through the dam.
        out = [(g if polygons(g) else longest(g.difference(pipe())), p) for g, p in out]
        out = [(g, p) for g, p in out if not g.is_empty]
    if HOME:
        return with_east(kind, out)
    # This lane runs along the very rim of the map and leaves it again at once.
    return [(g, p) for g, p in out if p.get("name") != "Borgmühl"]


@lru_cache
def waters():
    """The waters with their pipes. What is placed on the map goes by `load("water")`, so that nothing moves because of a pipe."""
    out = load("water")
    if TOWN:
        out = [(g if polygons(g) or p["class"] not in STREAM else below_rails(g), p) for g, p in out]
    return [(g if polygons(g) or p["class"] not in STREAM else below_paths(g, [o for o, _ in out if o is not g]), p) for g, p in out]


@lru_cache
def railway_ground():
    """The ground of the railway, without gaps between its tracks."""
    return unary_union([g.buffer(14) for g, p in load("segment") if p["subtype"] == "rail"]).buffer(-9)


def below_rails(stream):
    """The stream without what runs in a pipe below the railway."""
    if not stream.intersects(railway_ground()):
        return stream
    left = [g for g in shapely.get_parts(stream.difference(railway_ground())) if g.length > 6]
    return left[0] if len(left) == 1 else shapely.MultiLineString(left)


def below_paths(stream, waters):
    """The stream without an end that lies at a footpath or a house: there the water still runs in its pipe."""
    if stream.geom_type != "LineString":
        return stream
    for x, y, *_ in (stream.coords[0], stream.coords[-1]):
        end = Point(x, y)
        near = [g.intersection(end.buffer(6)).buffer(ROADS[p["class"]][1] / 2 + 0.9) for g, p in load("segment")
                if p["subtype"] == "road" and p["class"] in ("footway", "path") and g.distance(end) < 2]
        near += [g.buffer(4) for g, _ in load("building") if g.distance(end) < 4]
        if near and all(o.distance(end) > 1.5 for o in waters):
            stream = longest(stream.difference(unary_union(near)))
    return stream


@lru_cache
def east():
    """What was drawn by hand in the east: the lake and the building site at Lünern."""
    plan = json.loads((HERE / "source" / "east.json").read_text())
    if TOWN:  # This part is so wide that it has places with the same numbers.
        plan |= {"lake": [[x + BEFORE, y] for x, y in plan["lake"]], "turning": [[x + BEFORE, y] for x, y in plan["turning"]], "site": [[x + BEFORE, y] for x, y in plan["site"]]}
        plan |= {k: [plan[k][0] + BEFORE, *plan[k][1:]] for k in ("island", "slipway")} | {"jetties": [[x + BEFORE, *more] for x, *more in plan["jetties"]]}
        plan["beach"] = [plan["beach"][0] + BEFORE, plan["beach"][1] + BEFORE, plan["beach"][2]]
    return plan


@lru_cache
def lake():
    """The water of the lake, with its island."""
    x, y, a, b = east()["island"]
    turn = [t * math.tau / 24 for t in range(24)]
    return shapely.Polygon(east()["lake"], [[(x + a * math.cos(t), y + b * math.sin(t)) for t in turn]])


@lru_cache
def site():
    return shapely.Polygon(east()["site"])


def more_stops():
    """The bus stops of this part that exist only in the game."""
    plan = json.loads((HERE / "source" / "bus_stops.json").read_text())
    return [(x + BEFORE, y, name) for x, y, name in plan["stops"] if (0 if HOME else -BEFORE) <= x < WIDTH - BEFORE - (0 if HOME else OVERLAP)]


def box_of(x, y, w, h, less=0):
    return shapely.box(x + less, y + less, x + w - less, y + h - less)


def halves(line, at):
    """A line in two parts that meet at this point."""
    far = line.project(at)
    one, other = (list(substring(line, *ends).coords) for ends in ((0, far), (far, line.length)))
    return LineString([*one[:-1], at]), LineString([at, *other[1:]])


def with_east(kind, features):
    """The data with the lake in the fields, and with a building site instead of Lünern."""
    plan, shore = east(), shapely.Polygon(east()["lake"])
    out = []
    for g, p in features:
        if g.intersects(site()) and kind in ("segment", "land_use", "land", "building", "infrastructure") and p.get("subtype") != "rail":
            if kind in ("building", "infrastructure"):
                continue
            g = g.difference(site().buffer(1.5) if kind == "segment" else site())
        if kind == "segment" and p["class"] in ("track", "path") and g.intersects(shore):
            g = g.difference(shore.buffer(plan["path"]))
        if not g.is_empty:
            out.append((g, p))
    if kind == "segment":
        # The way to the lake begins at a corner of the Werler Straße, so that buses and cars can turn off there.
        start = Point(plan["road"][0])
        out = [part for g, p in out for part in ([(half, p) for half in halves(g, start)] if p.get("name") == "Werler Straße" and g.distance(start) < 1 else [(g, p)])]
        for name in ("road", "bus_loop"):
            out.append((LineString(plan[name]), {"subtype": "road", "class": "unclassified", "name": plan["road_name"], "osm": f"lake/{name}"}))
        out.append((LineString(shore.buffer(plan["path"]).simplify(0.5).exterior.coords), {"subtype": "road", "class": "path", "osm": "lake/path"}))
        out.append((LineString(plan["site_track"]), {"subtype": "road", "class": "track", "osm": "site/track"}))
    elif kind == "land_use":
        x0, x1, wide = plan["beach"]
        out.append((shore.buffer(24), {"class": "shore", "osm": "lake/shore"}))
        # People wait for the bus on grass, not in the field.
        out.append((shapely.Polygon(plan["bus_loop"]).buffer(16), {"class": "shore", "osm": "lake/bus_loop"}))
        out.append((shore.buffer(wide - 1).intersection(shapely.box(x0, 0, x1, 1700)), {"class": "beach", "osm": "lake/beach"}))
        out.append((site(), {"class": "site", "osm": "site"}))
    elif kind == "land":
        out += [(Point(x, y).buffer(r), {"class": "scrub", "osm": f"lake/{x}"}) for x, y, r in plan["groves"]]
    elif kind == "water":
        out.append((lake(), {"class": "lake", "osm": "lake"}))
    elif kind == "infrastructure":
        out.append((shapely.Polygon(plan["parking"]), {"class": "parking", "osm": "lake/parking"}))
    return out


def longest(line):
    """The line without the short bits that a cut leaves over."""
    parts = [part for part in getattr(line, "geoms", [line]) if part.length > 6 or not hasattr(line, "geoms")]
    return shapely.MultiLineString(parts) if len(parts) > 1 else parts[0] if parts else LineString()


@lru_cache
def pipe():
    """Where the stream runs in a pipe: below the dam and the ways at its foot."""
    near = dam().buffer(6)
    ways = [g.intersection(near).buffer(ROADS[p["class"]][1] / 2 + 2) for g, p in load("segment")
            if p["subtype"] == "road" and p["class"] in ROADS and g.intersects(near)]
    return unary_union([dam(), *ways])


@lru_cache
def dam():
    """The dam that holds back floods in the Bimbergtal."""
    return next((g for g, p in load("infrastructure") if p["class"] == "dam"), shapely.Polygon())


@lru_cache
def motorway():
    """The carriageways of the A 44: the pieces on the ground, and those on viaducts."""
    ground, bridges = [], []
    frame = shapely.box(-30, 0, WIDTH + 30, HEIGHT)
    for g, p in load("segment"):
        if p["class"] == "motorway":
            cuts = [g.interpolate(t, normalized=True) for t in sorted(t for b in p["bridges"] for t in b)]
            at = [0] + [g.project(c) for c in cuts] + [g.length]
            for i, (a, b) in enumerate(zip(at, at[1:])):
                piece = substring(g, a, b).intersection(frame)
                if piece.length > 1:
                    (bridges if i % 2 else ground).extend(getattr(piece, "geoms", [piece]))
    return ground, bridges


def viaducts():
    """Both carriageways of every viaduct as [northern line, southern line], from west to east."""
    lines = sorted((LineString(sorted(line.coords)) for line in motorway()[1]), key=lambda line: line.centroid.x)
    pairs = []
    while lines:
        a = lines.pop(0)
        b = min((o for o in lines if a.distance(o) < 25), key=a.distance, default=None)
        if b is not None:
            lines.remove(b)
            pairs.append(sorted((a, b), key=lambda line: line.centroid.y))
    return pairs


def half_width(p):
    """Half of the width of a stream in metres. The Mühlenbach gave the village its name and is the widest."""
    return 1.7 if p.get("name") == "Mühlenbach" else STREAM[p["class"]]


def rounded(line):
    """The line without its corners; water does not turn on the spot. Its ends stay."""
    at = np.array(line.coords)[:, :2]
    for _ in range(3):
        if len(at) < 3:
            break
        a, b = at[:-1], at[1:]
        at = np.vstack([at[:1], np.stack([a * 0.75 + b * 0.25, a * 0.25 + b * 0.75], 1).reshape(-1, 2)[1:-1], at[-1:]])
    return LineString(at)


def streams():
    """Every stream as (line in the direction of its water, half of its width)."""
    return [(rounded(line), half_width(p)) for g, p in waters() if not polygons(g) and p["class"] in STREAM
            for line in getattr(g, "geoms", [g])]


def added_ways():
    """Ways that OpenStreetMap lacks, like the roads."""
    found = ways_by_hand()["ways"] if HOME else []
    return [(LineString(w["line"]), {"subtype": "road", "class": w["class"], "osm": w["osm"]}) for w in found]


def lay_ways(ground, edges, barriers, things, roads, dirt):
    """Takes the unwanted ways out of the roads and puts the added ones in, which it returns.

    It comes after everything has been planted, so that nothing moves apart from what stands on the new ways.
    """
    gone = [g for g, p in roads if p["osm"] in ways_by_hand()["left_out"]]
    if gone:
        roads[:] = [(g, p) for g, p in roads if g not in gone]
        edges[..., 2] = edge_field([(g, r) for g, r in dirt if g not in gone])
        bare = (ground == G["track"]) & raster(unary_union(gone).buffer(ROADS["track"][1] / 2))
        # The land beside the way takes its place, from both sides towards the middle.
        while bare.any():
            y, x = np.nonzero(bare)
            for dy, dx in ((0, -1), (0, 1), (-1, 0), (1, 0)):
                near = np.clip(y + dy, 0, HEIGHT - 1), np.clip(x + dx, 0, WIDTH - 1)
                good = ~bare[near] & (ground[near] != G["sidewalk"]) & ~np.isin(ground[near], list(ROAD))
                ground[y[good], x[good]] = ground[near][good]
            bare &= ground == G["track"]
    ways = added_ways()
    for g, p in ways:
        name, width, _ = ROADS[p["class"]]
        cells, water = raster(g.buffer(width / 2)), ground == G["water"]
        ground[cells & ~water] = G[name]
        ground[cells & water] = G["planks"]
        edges[..., 2] = np.minimum(edges[..., 2], edge_field([(g, width / 2)]))
        free = g.buffer(width / 2 + 1)
        things[:] = [t for t in things if not free.contains(Point(t[1], t[2]))]
    rails = bridge_rails(ways, ground)
    barriers += rails
    sides = unary_union([LineString(line).buffer(0.8) for _, line in rails])
    things[:] = [t for t in things if not sides.contains(Point(t[1], t[2]))]
    uncover([((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for _, (a, b) in rails], things)
    return ways


def turning_circles(roads):
    """The roads with round turning circles in place of the crooked loops in the data."""
    out = list(roads)
    for (cx, cy), r, into, back in CIRCLES:
        def ends(g):
            return {tuple(round(float(v), 1) for v in c[:2]) for c in (g.coords[0], g.coords[-1])}

        loop = [(g, p) for g, p in out if g.geom_type == "LineString" and ends(g) == {into, back}]
        assert len(loop) == 2, "The loop in the data has changed."
        out = [q for q in out if all(q[0] is not g for g, _ in loop)]
        a, b = (math.atan2(y - cy, x - cx) for x, y in (into, back))

        def arc(start, end):
            return [(cx + r * math.cos(t), cy + r * math.sin(t)) for t in np.linspace(start, end, 25)]

        while b > a:
            b -= math.tau
        out += [(LineString([into, *arc(a, b), back]), loop[0][1]), (LineString(arc(a, b + math.tau)), loop[1][1])]
    return out


def islands():
    """The planted islands of the turning circles: middle and radius."""
    return [(x, y, r - ROADS["residential"][1] / 2) for (x, y), r, *_ in CIRCLES]


@lru_cache(None)
def loose_ends():
    """Where a stream begins or ends on land, as [kind, x, y, direction of its water].

    Away from the roads a first point is a spring; every other loose end leads into a pipe.
    """
    water = waters()
    roads = unary_union([g for g, p in load("segment") if p["subtype"] == "road"])
    shapely.prepare(roads)
    out = []
    for g, p in water:
        if polygons(g) or p["class"] not in STREAM:
            continue
        for line in getattr(g, "geoms", [g]):
            for end, at in ((Point(line.coords[0]), 0), (Point(line.coords[-1]), line.length)):
                inside = 3 < end.x < WIDTH - 3 and 3 < end.y < HEIGHT - 3
                if not inside or any(o is not g and o.distance(end) < 1.5 for o, _ in water):
                    continue
                q = line.interpolate(abs(at - 3))
                d = q.distance(end) or 1
                kind = "spring" if not at and roads.distance(end) > 8 and not dam().distance(end) <= 1 else "culvert"
                out.append([kind, end.x, end.y, (q.x - end.x) / d, (q.y - end.y) / d])
    return out


@lru_cache(None)
def mouths():
    """Where a pipe ends in a stream: [x, y, direction of the pipe, direction away from it along the stream, half of the stream's width].

    Unless the stream runs north, the pipe is turned to the south, so that its opening can be seen.
    """
    out = []
    for kind, x, y, u, v in loose_ends():
        if kind == "culvert":
            half = max(h for line, h in streams() if min(Point(q).distance(Point(x, y)) for q in (line.coords[0], line.coords[-1])) < 0.1)
            a, b = (u, v + 1.3) if v > -0.6 else (u, v)
            long = math.hypot(a, b)
            out.append([x, y, a / long, b / long, u, v, half])
    return out


def pipe_walls():
    """The wall across the end of every pipe and its wings along the banks. The water lies to its left."""
    out = []
    for x, y, a, b, u, v, half in mouths():
        def at(across, along=0, out_by=0):
            return [round(x - b * across + u * along - v * out_by, 2), round(y + a * across + v * along + u * out_by, 2)]
        wide = half + 0.6
        out.append(["culvert", [at(wide, 1, 0.4), at(wide), at(-wide), at(-wide, 1, -0.4)]])
    return out


def load_water():
    """The waters of the data and a small pool at every spring."""
    pools = [(Point(x, y).buffer(2.2), {"class": "spring"}) for kind, x, y, *_ in loose_ends() if kind == "spring"]
    lakes = [(g, p) for g, p in waters() if polygons(g)]
    # The water does not go round the back of the wall that it comes out of.
    behind = unary_union([LineString([(x - 5 * u, y - 5 * v), (x, y)]).buffer(5, cap_style="flat") for x, y, u, v, *_ in mouths()])
    ends = [Point(x, y).buffer(0.1) for x, y, *_ in mouths()]
    flat = [(line.buffer(half).difference(behind), {"class": "stream"}) if any(line.intersects(e) for e in ends) else (line, {"class": "stream", "half": half})
            for line, half in streams()]
    return lakes + flat + pools


def polygons(geometry):
    if geometry.geom_type == "Polygon":
        return [] if geometry.is_empty else [geometry]
    return [p for g in getattr(geometry, "geoms", []) for p in polygons(g)]


def raster(geometry, pad=0):
    """Tiles whose centre lies in the geometry, as an array of the map plus a margin."""
    img = Image.new("1", (WIDTH + 2 * pad, HEIGHT + 2 * pad))
    for p in polygons(geometry):
        xs, ys = (math.floor(p.bounds[0]) - 1, math.floor(p.bounds[1]) - 1)
        w, h = math.ceil(p.bounds[2]) - xs + 2, math.ceil(p.bounds[3]) - ys + 2
        part = Image.new("1", (w, h))
        d = ImageDraw.Draw(part)
        def move(ring):
            return [(x - xs - 0.5, y - ys - 0.5) for x, y in ring.coords]
        d.polygon(move(p.exterior), fill=1)
        for hole in p.interiors:
            d.polygon(move(hole), fill=0)
        img.paste(1, (xs + pad, ys + pad), part)
    return np.array(img)


def paint(field, geometry, value):
    """Sets the tiles whose centre lies in the geometry. Only looks at the map around it, so it is quick for small ones."""
    for p in polygons(geometry):
        x0, y0, x1, y1 = math.floor(p.bounds[0]) - 1, math.floor(p.bounds[1]) - 1, math.ceil(p.bounds[2]) + 1, math.ceil(p.bounds[3]) + 1
        part = Image.new("1", (x1 - x0, y1 - y0))
        d = ImageDraw.Draw(part)
        for ring, fill in ((p.exterior, 1), *((hole, 0) for hole in p.interiors)):
            d.polygon([(x - x0 - 0.5, y - y0 - 0.5) for x, y in ring.coords], fill=fill)
        left, top = max(0, x0), max(0, y0)
        if x1 > left and y1 > top:
            there = field[top:y1, left:x1]
            there[np.array(part)[top - y0:, left - x0:][:there.shape[0], :there.shape[1]]] = value


def seeded(*key):
    return random.Random("/".join(map(str, key)))


def aerial_facts():
    """What was read from the aerial images, see read_aerial.py."""
    read, by_eye = (json.loads((HERE / SOURCE / f"{name}.json").read_text()) for name in ("aerial", "aerial_by_eye"))
    return {**read, **by_eye, "roofs": read["roofs"] | by_eye.get("roofs", {})}


def sow(ground, names, step):
    """Put the crops of the aerial images on the farmland; `step` is pixels per metre."""
    crops = np.zeros((HEIGHT, WIDTH), np.uint8)
    crops[:, :OLD_EAST] = np.array(Image.open(HERE / SOURCE / "fields.png").resize((OLD_EAST, HEIGHT), Image.NEAREST))
    for geometry, p in load("land_use"):
        if p["class"] == "farmland":  # Specks and strips along the edge belong to what the field grows.
            field = raster(geometry)
            share = np.bincount(crops[field], minlength=len(CROPS))
            share[0] = 0
            if share.any():
                crops[field & (share < 0.12 * share.sum())[crops]] = share.argmax()
                beyond = field & (crops == 0)  # The aerial images end at the old eastern edge.
                beyond[:, :OLD_EAST] = False
                crops[beyond] = share.argmax()
    crops = crops.repeat(step, 0).repeat(step, 1)
    farmland = np.isin(ground, [names.index(c) for c in CROPS[1:]])
    for i, crop in enumerate(CROPS[1:], 1):
        ground[farmland & (crops == i)] = names.index(crop)


def uelzen():
    """What is placed by hand in the west, with the origin of that part."""
    plan = json.loads((HERE / SOURCE / "village.json").read_text())
    by = west.GROWN

    def move(line):
        return [[q[0] + by, *q[1:]] for q in line]

    return {
        **{k: [move(r) for r in plan[k]] for k in ("yards", "meadows", "sand")},
        "buildings": [b | {"at": [b["at"][0] + by, b["at"][1]]} for b in plan["buildings"]],
        "clear": [[x0 + by, y0, x1 + by, y1] for x0, y0, x1, y1 in plan["clear"]],
        "things": [[kind, x + by, *more] for kind, x, *more in plan["things"]],
        "barriers": [[kind, move(line)] for kind, line in plan["barriers"]],
        "animals": [[kind, x + by, y] for kind, x, y in plan["animals"]],
        "power": [move(line) for line in plan["power"]],
        "pond": {**plan["pond"], "water": move(plan["pond"]["water"])},
        "substation": {k: move(v) for k, v in plan["substation"].items()},
    }


def turn_bench(things):
    """The bench on the Mühlhauser Berg stands along its street and looks over it. Its foot is at the southern end."""
    (bench,) = [t for t in things if t[0] == "bench" and math.dist(t[1:3], (1059.6, 382.1)) < 1]
    bench[1:] = [1060.2, 383.9, "west"]


def furnish_uelzen(ground, buildings, things, barriers, roads):
    """The farms, the playground and the substation of Uelzen. Runs last, so that nothing else moves."""
    plan = uelzen()
    for change in plan["buildings"]:
        (b,) = [b for b in buildings if [b["x"], b["y"]] == change["at"]]
        b.pop("solar", None)
        b.update({k: v for k, v in change.items() if k != "at"})
        if b["form"] != "haus":
            b.pop("back", None)
            b.pop("door", None)
    station = plan["substation"]
    fence = shapely.Polygon(station["fence"])
    wild = ("tree", "spruce", "bush", "willow", "blossom", "pollard", "thuja")
    masts = [(x, y) for line in plan["power"] for x, y, stands in line if stands]
    things[:] = [t for t in things if not any(x0 < t[1] < x1 and y0 < t[2] < y1 for x0, y0, x1, y1 in plan["clear"])
                 and not (t[0] in wild and (fence.contains(Point(t[1], t[2])) or any(abs(t[1] - x) < 6 and -3 < t[2] - y < 5 for x, y in masts)))]
    barriers[:] = [b for b in barriers if not any(shapely.box(x0, y0, x1, y1).intersects(LineString(b[1])) for x0, y0, x1, y1 in plan["clear"])]
    barriers += plan["barriers"]
    ways = unary_union([g.buffer(ROADS[p["class"]][1] / 2 + 1) for g, p in roads if p["class"] in ROADS and g.intersects(fence)]
                       + [g.buffer(3) for g, p in load("segment") if p["subtype"] == "rail" and g.intersects(fence)])
    houses = unary_union([shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in buildings])
    line = fence.exterior.difference(ways.buffer(1.5)).difference(houses.buffer(1))
    barriers += [["mesh", points(part)] for part in getattr(line, "geoms", [line]) if part.length > 4]
    gear = [["transformer", x, y] for x, y in station["transformers"]]
    full = unary_union([ways, houses.buffer(1)] + [Point(x, y).buffer(7) for _, x, y in gear] + [Point(x, y).buffer(4) for x, y in masts])
    area = shapely.Polygon(station["area"])
    x0, y0, x1, y1 = area.bounds
    for y in range(int(y0) + 6, int(y1), 9):
        for x in range(int(x0) + 7, int(x1), 14):
            foot = shapely.box(x - 6.5, y - 1.5, x + 6.5, y + 0.5)
            if area.contains(foot) and not foot.intersects(full):
                gear.append(["gantry", x, y])
    things += plan["things"] + gear + [["power_mast", x, y] for x, y in masts]
    things.sort(key=lambda t: (t[2], t[1]))
    return plan["animals"]


# What else covers the ground in a town: how late it is painted, and with what
TOWN_LAND = {"park": (0, "lawn"), "garden": (0, "lawn"), "cemetery": (0, "lawn"), "dog_park": (0, "meadow"), "orchard": (0, "meadow"), "pedestrian": (3, "yard"),
             "commercial": (1, "lawn"), "retail": (1, "yard"), "railway": (1, "gravel"), "brownfield": (0, "meadow"), "construction": (1, "yard"),
             "plant_nursery": (0, "soil"), "college": (1, "lawn"), "stadium": (1, "lawn"), "water_park": (0, "lawn"), "garages": (1, "concrete")}


def furnish_town(buildings, things):
    """The fountains, the market and the trees on the squares of the town."""
    plan = oldtown.plan()
    new = [[kind, x + BEFORE, y] for kind, x, y in plan["things"]] + [["tree", x + BEFORE, y] for x, y in plan["trees"]]
    houses = [shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in buildings]
    near = shapely.STRtree(houses)
    around = sorted(((dx, dy) for dx in range(-8, 9) for dy in range(-8, 9)), key=lambda d: math.hypot(*d))
    for n, t in enumerate(new):  # A house may stand a little nearer than in reality.
        room = {"tree": 1.5, "parasol_red": 2.3, "parasol_green": 2.3}.get(t[0], 3.8)
        t[1:] = next([t[1] + dx, t[2] + dy] for dx, dy in around if not len(near.query(shapely.box(t[1] + dx - room, t[2] + dy - 2, t[1] + dx + room, t[2] + dy + 5.5), "intersects"))
                     and all(abs(o[1] - t[1] - dx) > 4.5 or abs(o[2] - t[2] - dy) > 3 for o in new[:n]))
    places = shapely.STRtree([Point(x, y) for _, x, y in new])
    things[:] = [t for t in things if not len(places.query(Point(t[1], t[2]), "dwithin", 4))] + new

    def house_at(x, y):
        x += BEFORE
        return next(b for b in buildings if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])

    for look in plan["looks"]:
        house = house_at(*look["at"])
        for key in ("back", "doors", "balcony", "solar"):
            house.pop(key, None)
        house |= {k: v for k, v in look.items() if k != "at"}
    for number, x, y in plan["shops"]:
        house = house_at(x, y)
        for key in ("back", "doors", "balcony"):
            house.pop(key, None)
        house |= {"shop": number, "door": [house["w"] / 2]}
        # Nothing stands before the front but the board with the offers.
        foot = house["y"] + house["h"]
        front = shapely.box(house["x"] - 0.5, foot - 0.5, house["x"] + house["w"] + 0.5, foot + 4)
        things[:] = [t for t in things if not front.contains(Point(t[1], t[2]))]
        things.append(["shop_board", house["x"] + house["w"] - 1.2, foot + 1])
    things.sort(key=lambda t: (t[2], t[1]))


@lru_cache(None)
def around_houses():
    """Everything up to 16 metres from a house."""
    return unary_union([g for g, _ in load("building")]).buffer(16)


def paint_land():
    if UELZEN:
        for kind, rings in (("yard", uelzen()["yards"]), ("meadow", uelzen()["meadows"]), ("sand", uelzen()["sand"])):
            for line in rings:
                yield 0, shapely.Polygon(line), G[kind]
    if TOWN:
        yield -1, oldtown.wall(), G["yard"]
        yield 2, ring.paved(), G["yard"]
        near = [g.buffer(10) for g, p in load("segment") if p["subtype"] == "road" and p["class"] != "alley" and g.intersects(oldtown.wall())]
        near += [g.buffer(8) for g, p in load("land_use") if p["class"] == "pedestrian"]
        for court in polygons(oldtown.wall().difference(unary_union(near)).buffer(-2).buffer(2)):
            if court.area > 120:
                yield 0, court, G["lawn"]
    for geometry, p in load("land_use"):
        kind = p["class"]
        if TOWN and kind in ("residential", "retail", "commercial") and geometry.area > 5000:  # The paving of the old town stays.
            geometry = geometry.difference(oldtown.wall())
        if TOWN and kind in TOWN_LAND:
            if kind != "retail" or geometry.area < 20000:
                yield TOWN_LAND[kind][0], geometry, G[TOWN_LAND[kind][1]]
            continue
        if kind == "farmland":
            code = G[seeded(p["osm"].split("@")[0]).choice(("wheat", "wheat", "maize", "beet", "furrow"))]
        else:
            code = {"meadow": G["meadow"], "grass": G["lawn"], "residential": G["lawn"], "farmyard": G["yard"],
                    "pitch": G["pitch"], "playground": G["sand"] if HOME else G["lawn"], "allotments": G["lawn"], "school": G["lawn"],
                    "kindergarten": G["lawn"], "industrial": G["gravel"],
                    "shore": G["grass"], "beach": G["sand"], "site": G["soil"]}.get(kind)
        if kind == "industrial":
            south = geometry.intersection(shapely.box(-200, EDGE, WIDTH + 200, HEIGHT + 200))
            yield 1, geometry.difference(south), code
            yield 1, south, G["lawn"]
            yield 3, south.intersection(around_houses()), G["concrete"]
        elif p.get("name") == "Gut Bimberg":
            yield 0, geometry, G["meadow"]
            for kind in ("concrete", "sand"):
                for line in valley()[kind]:
                    yield 0, shapely.Polygon(line), G[kind]
        elif code is not None:
            order = 1 if kind in ("residential", "industrial", "school", "kindergarten") else 0
            yield order, geometry, code
    for geometry, p in load("land"):
        code = {"forest": G["forest"], "wood": G["forest"], "scrub": G["grass"], "grassland": G["meadow"]}.get(p["class"])
        if code is not None and polygons(geometry):
            yield 2, geometry, code


def build_ground():
    ground = np.zeros((HEIGHT, WIDTH), np.uint8)
    # Yards, pitches and playgrounds lie inside residential areas, so those come first.
    layers = layers_of_land()
    for _, geometry, code in layers:
        paint(ground, geometry, code)
    sow(ground, GROUND, 1)
    village = raster(unary_union([g for g, p in load("land_use") if p["class"] in ("residential", "farmyard", "school") + (("retail", "commercial", "industrial") if TOWN else ())]).buffer(6))

    for geometry, p in load("water") + [(g, p) for g, p in load_water() if p["class"] == "spring"]:
        if polygons(geometry):
            paint(ground, geometry, G["water"])
        elif p["class"] in STREAM:
            for line in getattr(geometry, "geoms", [geometry]):
                paint(ground, rounded(line).buffer(half_width(p)), G["water"])
    water = ground == G["water"]

    streets = village.copy()  # where pavements lie beside the roads
    for g, p in load("land_use"):
        if p["class"] == "industrial":
            streets[EDGE:] |= raster(g.buffer(6))[EDGE:]
    segments = load("segment")
    rails = [(g, p) for g, p in segments if p["subtype"] == "rail"]
    roads = turning_circles([(g, p) for g, p in segments if p["subtype"] == "road" and g.length > 0 and p["class"] != "motorway"])
    roads += [(g, {"class": "motorway", "osm": f"a44/{i}"}) for i, g in enumerate(motorway()[0])]
    if TOWN:
        roads, _ = ring.cut(roads)
    for g, _ in rails:
        paint(ground, g.buffer(2.4), G["gravel"])
    for geometry, p in load("infrastructure"):
        if p["class"] == "parking":
            paint(ground, geometry, G["asphalt"])
    for geometry in (shapely.Polygon(east()["turning"]), box_of(*east()["slipway"])):
        paint(ground, geometry, G["asphalt"])

    pavement = [g.buffer(ROADS[p["class"]][1] / 2 + WALK) for g, p in roads if ROADS[p["class"]][2]]
    ground[raster(unary_union(pavement)) & streets] = G["sidewalk"]
    order = {name: i for i, name in enumerate(ROADS)}
    for g, p in sorted(roads, key=lambda r: order[r[1]["class"]]):
        name, width, _ = ROADS[p["class"]]
        paint(ground, g.buffer(width / 2), G[name])
        x0, y0, x1, y1 = (max(0, int(v)) for v in g.buffer(width).bounds)
        if name == "path" and water[y0:y1 + 2, x0:x1 + 2].any():
            ground[raster(g.buffer(width / 2)) & water] = G["planks"]
    for x, y, r in islands():
        paint(ground, Point(x, y).buffer(r), G["lawn"])
    for jetty in east()["jetties"]:
        paint(ground, box_of(*jetty), G["planks"])
    return ground, village, streets, roads, rails


def dominant_angle(polygon):
    ring = list(polygon.minimum_rotated_rectangle.exterior.coords)
    a, b = max(zip(ring, ring[1:]), key=lambda e: math.dist(*e))
    return (math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) + 45) % 90 - 45


def footprint(polygon):
    """The building as (x, y, mask) on the grid; nearly rectangular ones become rectangles."""
    x0, y0, x1, y1 = polygon.bounds
    if polygon.area / ((x1 - x0) * (y1 - y0)) > 0.8:
        w, h = max(2, round(x1 - x0)), max(3, round(y1 - y0))
        return round((x0 + x1 - w) / 2), round((y0 + y1 - h) / 2), np.ones((h, w), bool)
    x, y = math.floor(x0), math.floor(y0)
    w, h = math.ceil(x1) - x, math.ceil(y1) - y
    img = Image.new("1", (w, h))
    ImageDraw.Draw(img).polygon([(a - x - 0.5, b - y - 0.5) for a, b in polygon.exterior.coords], fill=1)
    return x, y, np.array(img)


def tidy(mask):
    """Drop everything narrower than two or shorter than three tiles."""
    m = np.pad(mask, 3)
    core = m.copy()
    for dy in range(3):
        for dx in range(2):
            core &= np.roll(m, (-dy, -dx), (0, 1))
    out = np.zeros_like(m)
    for dy in range(3):
        for dx in range(2):
            out |= np.roll(core, (dy, dx), (0, 1))
    return out[3:-3, 3:-3]


def pavement_of(roads):
    """The streets with their pavements, as one shape."""
    return unary_union([g.buffer(ROADS[p["class"]][1] / 2 + WALK) for g, p in roads if ROADS[p["class"]][2]])


def place_buildings(ground, streets, roads):
    """Turn every group of touching buildings upright and keep the streets and pavements free."""
    paved = polygons(pavement_of(roads))
    shapely.prepare(paved)
    near_paved = shapely.STRtree(paved)
    beside = raster(unary_union(paved).buffer(2)) & streets
    source = [(polygons(g)[0], p) for g, p in load("building") if polygons(g)]
    source = [(g, p) for g, p in source if g.area >= 6]
    marks, source = oldtown.landmarks(source) if TOWN else ([], source)
    old = [(g, p) for g, p in source if TOWN and oldtown.wall().contains(g.centroid)]
    source = [b for b in source if not TOWN or not oldtown.wall().contains(b[0].centroid)]
    merged = polygons(unary_union([g.buffer(0.4) for g, _ in source]))
    tree = shapely.STRtree(merged)
    groups = [[] for _ in merged]
    for g, p in source:
        groups[tree.nearest(g.representative_point())].append((g, p))
    keep_free = np.isin(ground, list(ROAD | {G["sidewalk"], G["water"], G["path"], G["planks"]}))
    taken = np.zeros_like(keep_free)
    placed, dropped = [], 0
    if TOWN:
        streets_ = np.isin(ground, list(ROAD | {G["sidewalk"]}))
        for houses, shut in ((marks, np.isin(ground, [G[n] for n in ("asphalt", "main_road", "sidewalk", "water", "gravel")])), (old, keep_free | raster(unary_union([g for g, p in load("land_use") if p["class"] == "pedestrian"])))):
            there, lost = oldtown.rows(houses, shut | taken, streets_)
            print(f"town: {len(there)} placed, {lost} without room")
            placed, dropped = placed + there, dropped + lost
            for x, y, mask, _ in there:
                taken[y:y + mask.shape[0], x:x + mask.shape[1]] = True
    # The east comes last, so that every house of the village keeps its number.
    def order(group):
        village = sum(g.area for g, _ in group if g.bounds[0] < OLD_EAST)
        return not village, -(village or sum(g.area for g, _ in group))

    def above(ys, xs):
        """How much of a pavement these square metres of houses cover, with the eaves beside them."""
        near = beside[ys, xs]
        whole = shapely.union_all(shapely.box(xs[near] - EAVES, ys[near], xs[near] + 1 + EAVES, ys[near] + 1))
        return sum(whole.intersection(paved[k]).area for k in near_paved.query(whole))

    def room(x, y, mask):
        """What is left of a building there beside streets, water and its neighbours."""
        free = np.zeros_like(mask)
        ys, xs = np.nonzero(mask)
        inside = (xs + x >= 0) & (xs + x < WIDTH) & (ys + y >= 0) & (ys + y < HEIGHT)
        ys, xs = ys[inside], xs[inside]
        free[ys, xs] = ~(keep_free[ys + y, xs + x] | taken[ys + y, xs + x])
        return tidy(free)

    def cut(x, y, mask):
        """The building without the strips along its sides that are above a pavement, as few as possible."""
        ys, xs = np.nonzero(mask)
        if above(ys + y, xs + x) <= 0.02:
            return mask

        def without(top, right, bottom, left):
            inner = np.s_[ys.min() + top:ys.max() + 1 - bottom, xs.min() + left:xs.max() + 1 - right]
            out = np.zeros_like(mask)
            out[inner] = mask[inner]
            return out

        strips = sorted((without(*n) for n in np.ndindex(7, 7, 7, 7) if sum(n) < 7), key=lambda m: -m.sum())
        for strip in strips:
            if above(*(c + d for c, d in zip(np.nonzero(strip), (y, x)))) <= 0.02 and len(rectangles(tidy(strip))) == len(rectangles(mask)):
                return strip
        # The wings of a large hall one by one.
        out, wings = np.zeros_like(mask), rectangles(mask)
        if len(wings) < 2:
            return mask
        for a, b, w, h in wings:
            wing = np.zeros_like(mask)
            wing[b:b + h, a:a + w] = True
            out |= cut(x, y, wing)
        return out

    for group in sorted(groups, key=order):
        if not group:
            continue
        largest = max((g for g, _ in group), key=lambda g: g.area)
        centre = unary_union([g for g, _ in group]).centroid
        angle = dominant_angle(largest)
        parts = [(footprint(affinity.rotate(g, -angle, origin=centre)), p) for g, p in group]

        def cells(dx, dy):
            for (x, y, mask), _ in parts:
                ys, xs = np.nonzero(mask)
                xs, ys = xs + x + dx, ys + y + dy
                inside = (xs >= 0) & (ys >= 0) & (xs < WIDTH) & (ys < HEIGHT)
                yield ys[inside], xs[inside]

        spots = [np.nonzero(mask) for (_, _, mask), _ in parts]
        down, along = (np.concatenate([s[k] + (y, x)[k] for s, ((x, y, _), _) in zip(spots, parts)]) for k in (0, 1))
        top, left = down.min() - 6, along.min() - 6
        size = down.max() - top + 7, along.max() - left + 7
        bad = np.zeros(size)
        a, b = max(0, top), max(0, left)
        here = np.s_[a:max(a, top + size[0]), b:max(b, left + size[1])]
        there = keep_free[here] * 1.0 + taken[here] * 2.0
        bad[a - top:a - top + there.shape[0], b - left:b - left + there.shape[1]] = there

        def cost(shift):
            return float(bad[down - top + shift[1], along - left + shift[0]].sum()) + 0.3 * math.hypot(*shift)

        def on_pavement(shift):
            """How much of the houses, with their eaves, is above a pavement, in square metres."""
            return above(*(np.concatenate(c) for c in zip(*((ys[stays], xs[stays]) for ys, xs in cells(*shift)
                                                             for stays in [~(keep_free[ys, xs] | taken[ys, xs])]))))

        def wings(shift):
            return [len(rectangles(room(x + shift[0], y + shift[1], mask))) for (x, y, mask), _ in parts]

        def lost(shift):
            return round(sum((keep_free[c] * 1.0 + taken[c] * 2.0).sum() for c in cells(*shift)))

        shift = min(((dx, dy) for dx in range(-6, 7) for dy in range(-6, 7)), key=cost)
        # The ground only knows whole metres. Where a street runs at a slant, a corner can still reach over the
        # edge of its pavement; then the houses step back, if they can without losing room. Otherwise `cut` makes them smaller.
        if on_pavement(shift) > 0.02:
            steps = [(shift[0] + dx, shift[1] + dy) for dx in range(-STEP, STEP + 1) for dy in range(-STEP, STEP + 1)]
            # Of steps of the same length, the one that leads away from the street.
            walls = shapely.union_all([shapely.box(x, y, x + mask.shape[1], y + mask.shape[0]) for (x, y, mask), _ in parts])
            near = [paved[k] for k in near_paved.query(walls.buffer(20))]
            steps = sorted((math.dist(s, shift), sum(affinity.translate(walls, *s).buffer(2).intersection(p).area for p in near), lost(s), s) for s in steps)
            most = lost(shift)
            # Saved games know a house by its number, so each keeps as many parts as it had.
            number = wings(shift)
            shift = next((s for *_, less, s in steps if less <= most and on_pavement(s) <= 0.02 and wings(s) == number), shift)
        for (x, y, mask), p in sorted(parts, key=lambda b: -b[0][2].sum()):
            x, y = x + shift[0], y + shift[1]
            free = tidy(cut(x, y, room(x, y, mask)))
            if not free.any():
                dropped += 1
                continue
            for j, i in zip(*np.nonzero(free)):
                taken[y + j, x + i] = True
            placed.append((x, y, free, p))
    return placed, taken, dropped


def neighbours(cells):
    """Bit mask of the neighbours that are set: 1 north, 2 east, 4 south, 8 west."""
    p = np.pad(cells, 1, mode="edge")
    return p[:-2, 1:-1] * 1 + p[1:-1, 2:] * 2 + p[2:, 1:-1] * 4 + p[1:-1, :-2] * 8


def edge_field(shapes):
    """Distance of every square metre to the edge of the shapes, negative inside."""
    far = 7.0
    field = np.full((HEIGHT, WIDTH), far)
    for geometry, half in shapes:
        filled = polygons(geometry)
        lines = [r for p in filled for r in (p.exterior, *p.interiors)] or getattr(geometry, "geoms", [geometry])
        x0, y0, x1, y1 = geometry.bounds
        reach = far + half
        down, along = max(0, int(y0 - reach)), max(0, int(x0 - reach))
        box = np.s_[down:min(HEIGHT, max(0, int(y1 + reach) + 1)), along:min(WIDTH, max(0, int(x1 + reach) + 1))]
        # What is out of reach must stay so after `half` is taken off below.
        part = np.full(field[box].shape, far + half)
        if not part.size:
            continue
        for line in lines:
            points = np.array(line.coords)[:, :2]
            for (ax, ay), (bx, by) in zip(points, points[1:]):
                left, right = max(0, int(min(ax, bx) - reach)), min(WIDTH, int(max(ax, bx) + reach) + 1)
                top, bottom = max(0, int(min(ay, by) - reach)), min(HEIGHT, int(max(ay, by) + reach) + 1)
                if left >= right or top >= bottom or (ax, ay) == (bx, by):
                    continue
                y, x = np.mgrid[top:bottom, left:right] + 0.5
                ux, uy = bx - ax, by - ay
                t = np.clip(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy), 0, 1)
                d = np.hypot(x - ax - t * ux, y - ay - t * uy)
                near = part[top - down:bottom - down, left - along:right - along]
                np.minimum(near, d, out=near)
        if filled:
            part[raster(geometry)[box]] *= -1
        field[box] = np.minimum(field[box], part - half)
    return np.clip(np.round(field * 20) + 128, 0, 255).astype(np.uint8)


def paved_paths(private, roads, dirt):
    """The edges of all paths of slabs. They end beside a dirt road, which runs on, and not on top of it.

    `dirt` is the field of the dirt roads. Their edge is drawn a little uneven, so the slabs reach 0.3 m below it.
    """
    def without(field, dirt):
        return np.maximum(field, np.clip(250 - dirt.astype(int), 0, 255)).astype(np.uint8)

    public = [(line, ROADS[p["class"]][1] / 2) for g, p in roads if surface_of(p) == "slabs" for line in getattr(g, "geoms", [g])]
    tracks = [(line, ROADS[p["class"]][1] / 2) for g, p in roads if surface_of(p) == "dirt" for line in getattr(g, "geoms", [g])]
    near = shapely.STRtree([line for line, _ in tracks])

    def into(line):
        """Lets a path that ends beside a track run on below its edge, so that it ends as the track runs."""
        if not isinstance(line, LineString):
            return line
        coords = [c[:2] for c in line.coords]
        for end, before in ((0, 1), (-1, -2)):
            (x, y), (u, v) = coords[end], coords[before]
            long = math.dist((x, y), (u, v))
            if long and any(tracks[k][0].distance(Point(x, y)) < tracks[k][1] + 1.5 for k in near.query(Point(x, y), "dwithin", 5)):
                coords[end] = (x + (x - u) / long * 1.2, y + (y - v) / long * 1.2)
        return LineString(coords)

    private = [(into(line), half) for line, half in private]
    ends = Counter((round(x, 1), round(y, 1)) for line, _ in public for x, y in (line.coords[0][:2], line.coords[-1][:2]))
    # A public path that only crosses a dirt road, or that one ends at, runs on itself.
    there = []
    for end, count in ends.items():
        if count == 1:
            around = Point(end).buffer(5)
            there += [(tracks[k][0].intersection(around), tracks[k][1]) for k in near.query(Point(end), "dwithin", 2)]
    there = [(part, half) for g, half in there for part in getattr(g, "geoms", [g]) if part.length > 0]
    return np.minimum(without(edge_field(private), dirt), without(edge_field(public), edge_field(there)))


def land_cover(rails, buildings):
    """What grows or lies on the ground, two pixels per metre."""
    def fine(geometry):
        img = Image.new("1", (WIDTH * 2, HEIGHT * 2))
        d = ImageDraw.Draw(img)
        for p in polygons(geometry):
            d.polygon([(x * 2 - 0.5, y * 2 - 0.5) for x, y in p.exterior.coords], fill=1)
        for p in polygons(geometry):
            for hole in p.interiors:
                d.polygon([(x * 2 - 0.5, y * 2 - 0.5) for x, y in hole.coords], fill=0)
        return np.array(img)

    land = np.zeros((HEIGHT * 2, WIDTH * 2), np.uint8)
    for _, geometry, code in layers_of_land():
        name = GROUND[code]
        land[fine(geometry)] = LAND.index("grass" if name == "lawn" else "paving" if TOWN and name == "yard" else name)
    sow(land, LAND, 2)
    for g, _ in rails:
        land[fine(g.buffer(3.2))] = LAND.index("grass")
    if HOME:
        land[fine(shapely.Polygon(farm()["concrete"]))] = LAND.index("concrete")
        land[fine(shapely.Polygon(farm()["garden"]))] = LAND.index("grass")
        x0, y0, x1, y1 = (2 * v for v in estate.plan()["frame"])
        part = land[y0:y1, x0:x1]
        part[part == LAND.index("concrete")] = LAND.index("grass")
        # Around the halls lies a strip of slabs.
        land[fine(unary_union([shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]).buffer(0.9) for b in estate.halls(buildings)]))] = LAND.index("paving")
        for kind in ("gravel", "paving", "concrete"):
            land[fine(estate.paved(kind))] = LAND.index(kind)
    return land


def farm():
    """The dairy farm in the Heerener Straße, which was drawn after the aerial images by hand."""
    return json.loads((HERE / "source" / "farm.json").read_text())


@lru_cache
def valley():
    """What was drawn by hand in the Bimbergtal."""
    if not HOME:
        return {"fences": [], "sand": [], "concrete": []}
    return json.loads((HERE / "source" / "bimberg.json").read_text())


def furnish_valley(buildings, things):
    """Horses and hay at Gut Bimberg, bales on the meadow, the solar field and the pillars."""
    plan = valley()
    for change in plan["buildings"]:
        (b,) = [b for b in buildings if [b["x"], b["y"]] == change["at"]]
        b.update({k: v for k, v in change.items() if k != "at"})
    things += plan["things"] + solar_field() + pillars()
    things.sort(key=lambda t: (t[2], t[1]))
    return plan["animals"]


def furnish_east(barriers, places, things):
    """What stands at the lake and on the building site, and the fence around it."""
    plan = east()
    # What grows by itself makes room for what is placed by hand.
    wild = ("tree", "spruce", "bush", "willow", "reeds", "blossom")
    things[:] = [t for t in things if t[0] not in wild or all(abs(t[1] - x) > 6 or abs(t[2] - y) > 5 for _, x, y in plan["things"])]
    things += plan["things"]
    things.sort(key=lambda t: (t[2], t[1]))
    x, y = plan["gate"]
    fence = LineString(plan["fence"]).difference(Point(x, y).buffer(5))
    barriers += [["site_fence", points(line)] for line in getattr(fence, "geoms", [fence])]
    places += [{"name": "Baustelle Lünern", "x": x - 4, "y": y}, {"name": "Bootsverleih am See", "x": 1594, "y": 1528}]


def rebuild_farm(buildings, things, taken):
    """Give the buildings of the farm their shape and fill its yard.

    This comes last, so that nothing else on the map moves when the farm changes."""
    plan = farm()
    for change in plan["buildings"]:
        (b,) = [b for b in buildings if [b["x"], b["y"]] == change["at"]]
        b.update({k: v for k, v in change.items() if k != "at"})
        if b.get("look") == "slurry":
            b.pop("door", None)
    plain = {"form": "halle", "wall": "grau", "floors": 1, "shape": "flat", "ridge": "front"}
    buildings += [plain | b for b in plan["new"]]
    for b in buildings:
        if b.get("look") or b.get("shop") == 3:
            taken[b["y"]:b["y"] + b["h"], b["x"]:b["x"] + b["w"]] = True
    things[:] = [t for t in things if not any(x0 < t[1] < x1 and y0 < t[2] < y1 for x0, y0, x1, y1 in plan["clear"])]
    things += plan["things"]
    return plan["animals"]


def rectangles(mask):
    """Cover a footprint with at most three upright rectangles, the largest first."""
    left, out = mask.copy(), []
    while len(out) < 3:
        best = (0, 0, 0, 0, 0)
        heights = np.zeros(left.shape[1], int)
        for y, row in enumerate(left):
            heights = np.where(row, heights + 1, 0)
            for x in range(len(heights)):
                low = heights[x]
                for e in range(x, len(heights)):
                    low = min(low, heights[e])
                    if not low:
                        break
                    if low * (e - x + 1) > best[0]:
                        best = (int(low * (e - x + 1)), x, int(y - low + 1), e - x + 1, int(low))
        area, x, y, w, h = best
        if out and (area < 16 or min(w, h) < 3):
            break
        if not area:
            break
        out.append((x, y, w, h))
        left[y:y + h, x:x + w] = False
    return out


# Buildings of a town that are houses with storeys and no halls, however large they are
TALL = ("apartments", "residential", "school", "hospital", "public", "civic", "office", "hotel", "train_station", "dormitory", "house")


def describe_buildings(placed, ground):
    """Kind, storeys, roof and walls of each building; the renderer draws them from this.

    Storeys and roof shape come from the data where it has them. Without a roof shape the
    ridge runs along the longer side, as it does on nearly every house here.
    """
    out, places = [], []
    plan_of_town = oldtown.plan() if TOWN else None
    seen = aerial_facts()
    estate = next((g for g, p in load("land_use") if p.get("name") == "Gut Bimberg"), shapely.Polygon())
    stables = {p["osm"] for g, p in load("building") if estate.contains(g.centroid)}
    for x, y, mask, p in placed:
        if "mark" in p:
            h, w = mask.shape
            out.append({"x": x, "y": y, "w": w, "h": h, "form": "haus", "roof": "anthrazit", "wall": p["mark"]["wall"], "floors": 3, "shape": "flat", "ridge": "side",
                        "door": [w / 2], "look": "town", "town": p["mark"]["town"]})
            places.append({"name": p["name"], "x": x + w / 2, "y": y + h + 1})
            continue
        osm = p["osm"].split("@")[0]
        rng = seeded("style", p["osm"].split("@")[0])
        area, kind = int(mask.sum()), p.get("class", "")
        cy, cx = min(HEIGHT - 1, max(0, y + mask.shape[0] // 2)), min(WIDTH - 1, max(0, x + mask.shape[1] // 2))
        yard = p["osm"] in stables or not TOWN and G["yard"] in ground[max(0, cy - 12):cy + 12, max(0, cx - 12):cx + 12]
        height = p.get("height") or 0
        floors = p.get("num_floors") or (2 if height > 5.6 or kind == "apartments" else 1 if height else rng.choices((1, 2), (62, 38))[0])
        roof = rng.choices(("anthrazit", "rot", "braun"), (44, 38, 18))[0]
        wall = rng.choices(("rot", "dunkel", "weiss", "creme", "grau", "sand"), (30, 12, 28, 14, 8, 8))[0]
        if yard:
            roof, wall = rng.choice(("rot", "rot", "anthrazit")), rng.choices(("rot", "dunkel", "fach"), (55, 20, 25))[0]
        roof = seen["roofs"].get(osm, roof)
        parts = rectangles(mask)
        inside = TOWN and oldtown.wall().contains(Point(x, y))
        if inside:  # Two or three storeys, and many a timbered house among them
            near_market = math.dist((x - BEFORE, y), plan_of_town["market"]) < 110
            floors = 1 if area < 45 else p.get("num_floors") or (3 if height > 9 or rng.random() < 0.45 else 2)
            wall = rng.choices(("fach", "weiss", "creme", "rot", "sand", "gelb", "grau", "rosa", "gruen"), (0 if area > 260 else 60 if near_market else 26, 24, 16, 12, 7, 5, 4, 3, 3))[0]
            roof = {"grau": "anthrazit", "hell": "braun"}.get(roof, roof)
        for n, (a, b, w, h) in enumerate(parts):
            shape_ = p.get("roof_shape") or ("hipped" if rng.random() < 0.08 else "gabled")
            if kind in ("garage", "garages", "carport", "shed", "hut") or w * h < 30 or w < 5:
                form = "garage"
            elif inside:
                form = "haus"
            elif kind in ("industrial", "warehouse", "commercial", "retail", "sports_hall") or area > 900 and not (TOWN and (oldtown.wall().contains(Point(x, y)) or height > 8 or kind in TALL)):
                form = "halle"
            elif yard and w * h > 130 and not TOWN:
                form = "scheune"
            else:
                form = "haus"
            if form == "haus" and n and w * h < 45:
                shape_ = "flat"
            if inside and form == "garage" and w * h >= 24 and w >= 5:
                form = "haus"
            ridge = "side" if w >= h * 0.95 or w > 16 else "front"
            if inside:
                ridge = "front" if w <= 13 and rng.random() < 0.6 else "side"
                shape_ = "flat" if w > 45 and area > 500 else "hipped" if w > 26 and area > 500 else "gabled" if w < 20 or shape_ == "flat" else shape_
            entry = {"x": x + a, "y": y + b, "w": w, "h": h, "form": form, "roof": roof, "wall": wall,
                     "floors": min(3, floors if not n or w * h > 60 else 1), "shape": shape_, "ridge": ridge}
            if kind in ("semidetached_house", "terrace") and w >= 11 or kind == "apartments" and w >= 18:
                entry["doors"] = 2
            if osm in seen["solar"] and not n:
                entry["solar"] = 1
            if n:
                entry["wing"] = 1
            out.append(entry)
        if p.get("name") and parts:
            a, b, w, h = parts[0]
            places.append({"name": p["name"], "x": x + a + w / 2, "y": y + b + h + 1})
    return out, sorted(places, key=lambda p: p["name"])


def dress(buildings, things, barriers):
    """Give the houses of fronts.json their real look, and add what stands beside them.

    Runs after everything else is placed, so that no house, tree or path moves.
    """
    seen = json.loads((HERE / SOURCE / "fronts.json").read_text())
    by = BEFORE  # The file counts from the corner of Mühlhausen.
    things += [[kind, x + by, *rest] for kind, x, *rest in seen["things"]]
    barriers += [[kind, [[x + by, y] for x, y in line]] for kind, line in seen.get("barriers", [])]
    for front in seen["fronts"]:
        x, y = front["at"][0] + by, front["at"][1]
        house = [b for b in buildings if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"]]
        if len(house) != 1:
            raise ValueError(f"{len(house)} houses at {x}, {y}")
        house[0].update({k: v for k, v in front.items() if k != "at"})


def doors_of(b):
    """Where the doors are, in metres from the left."""
    if "door" in b:
        return b["door"]
    if b["form"] != "haus" or b.get("ridge") == "front" and b["shape"] != "flat":
        return [b["w"] / 2]
    if b.get("doors") == 2:
        return [b["w"] / 2 - 1.6, b["w"] / 2 + 1.6]
    return [b["w"] * 0.32]


def free_doors(taken, buildings):
    """Move doors that another building hides to a free part of the front, or leave them out."""
    def free(b, door):
        x, y = b["x"] + door, b["y"] + b["h"]
        cells = taken[y:y + 2, max(0, math.floor(x - 1)):math.ceil(x + 1)]
        return 0 <= x < WIDTH and not cells.any()

    for b in buildings:
        if b["form"] != "haus" or b.get("wing"):
            continue
        doors = doors_of(b)
        if all(free(b, d) for d in doors):
            continue
        spots = [d for d in np.arange(1.5, b["w"] - 1.4, 0.5) if free(b, d)]
        b["door"] = [float(min(spots, key=lambda d: abs(d - doors[0])))] if spots else []
        b.pop("doors", None)


@lru_cache(None)
def layers_of_land():
    """What `paint_land` paints, from the lowest layer to the highest one."""
    return sorted(paint_land(), key=lambda l: (-(l[0] == 1), l[0], -l[1].area))


def door_paths(ground, taken, buildings):
    """Slab paths from the doors, and drives from the garages, to the nearest street or yard.

    Returns both and the garages that have a drive. Paths lead around houses and water.
    """
    solid = taken | (ground == G["water"])
    padded = np.pad(solid, 1)
    beside = sum(padded[1 + dy:1 + dy + HEIGHT, 1 + dx:1 + dx + WIDTH].astype(int) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) > 0
    near = np.zeros_like(solid)
    for b in buildings:
        near[max(0, b["y"] - 30):b["y"] + b["h"] + 30, max(0, b["x"] - 30):b["x"] + b["w"] + 30] = True

    shut, tight = solid.tobytes(), beside.tobytes()

    def routes(goal, reach):
        """For every square the way to the goal: distance and the next square."""
        # Plain lists are several times quicker here than arrays, as every tile is asked on its own.
        far, step = np.where(goal, 0, np.inf).ravel().tolist(), {}
        edge = goal & (neighbours(~goal) > 0) & near
        queue = [(0.0, int(y), int(x)) for y, x in zip(*np.nonzero(edge))]
        while queue:
            d, y, x = heapq.heappop(queue)
            here = y * WIDTH + x
            if d > far[here] or d > reach:
                continue
            for dy, dx, way in ((0, 1, 1), (1, 0, 1), (0, -1, 1), (-1, 0, 1), (1, 1, 1.42), (1, -1, 1.42), (-1, 1, 1.42), (-1, -1, 1.42)):
                a, b = y + dy, x + dx
                if not (0 <= a < HEIGHT and 0 <= b < WIDTH) or shut[there := a * WIDTH + b] or shut[a * WIDTH + x] or shut[y * WIDTH + b]:
                    continue
                e = d + way * (2.5 if tight[there] else 1)
                if e < far[there]:
                    far[there], step[a, b] = e, (y, x)
                    heapq.heappush(queue, (e, a, b))
        return np.array(far).reshape(solid.shape), step

    def straight(a, b, clear):
        n = int(math.dist(a, b) * 2) + 1
        return not any(clear[int(a[1] + (b[1] - a[1]) * i / n), int(a[0] + (b[0] - a[0]) * i / n)] for i in range(n + 1))

    def way(x, y, table, clear):
        """The line from (x, y) to the goal with as few corners as possible."""
        far, step = table
        at = (int(y), int(x))
        if not np.isfinite(far[at]):
            return None
        line = [(x, y)]
        while at in step and far[at] > 0:
            at = step[at]
            line.append((at[1] + 0.5, at[0] + 0.5))
        out, i = [line[0]], 0
        while i < len(line) - 1:
            i = max((j for j in range(i + 1, len(line)) if j == i + 1 or straight(line[i], line[j], clear)))
            out.append(line[i])
        return out if len(out) > 1 else None

    street = np.isin(ground, list(ROAD | {G["sidewalk"]}))
    on_foot, by_car = routes(street | np.isin(ground, [G["path"], G["yard"]]), 60), routes(street | (ground == G["yard"]), 40)
    walks, drives, driven = [], [], set()

    def faces_north(b, x):
        """Whether the street is behind the building, seen from the south, where the player sees it from."""
        def far(y, table):
            free = 0 <= y - 1 and y + 1 < HEIGHT and 0 <= x < WIDTH and not solid[y - 1:y + 2, int(x)].any()
            return table[0][y, int(x)] if free else np.inf

        front, behind = far(b["y"] + b["h"] + 1, by_car), far(b["y"] - 2, by_car)
        if b["form"] == "haus" and far(b["y"] + b["h"] + 1, on_foot) < 8:
            return False
        return behind + b["h"] * 0.6 < front

    for b in buildings:
        if b["form"] in ("haus", "garage") and not (b.get("wing") and b["form"] == "haus"):
            side = [faces_north(b, b["x"] + d) for d in doors_of(b)]
            if side and all(side):
                b["back"] = 1
    for b in buildings:
        if b.get("wing") and b["form"] != "garage":
            continue
        for door in doors_of(b):
            x, y = b["x"] + door, b["y"] + b["h"]
            if b.get("back"):
                car = b["form"] != "haus"
                line = way(x, b["y"] - 1.5, by_car if car else on_foot, beside if car else solid)
                if line:
                    (drives if car else walks).append(LineString([(x, b["y"]), *line]))
                    if car:
                        driven.add((b["x"], b["y"]))
                continue
            if not (0 <= x < WIDTH and y + 2 < HEIGHT) or solid[y:y + 2, int(x)].any():
                continue
            if on_foot[0][y, int(x)] == 0:
                driven.add((b["x"], b["y"]))
                continue
            car = b["form"] != "haus"
            line = way(x, y + 1.5, by_car if car else on_foot, beside if car else solid)
            if line:
                (drives if car else walks).append(LineString([(x, y), *line]))
                if car:
                    driven.add((b["x"], b["y"]))
    return walks, drives, driven


def garden_fences(ground, taken, roads, buildings, paths):
    """Fences, hedges and low walls around the front gardens, one kind for each house.

    The data knows only a few of them, so these are invented; the known ones are in walls().
    """
    houses = [b for b in buildings if b["form"] in ("haus", "scheune")]
    centres = shapely.STRtree([Point(b["x"] + b["w"] / 2, b["y"] + b["h"] / 2) for b in houses])
    closed = taken | np.isin(ground, list(ROAD | {G[n] for n in ("water", "sidewalk", "path", "planks", "yard", "pitch")}))
    for line, room in paths:
        paint(closed, line.buffer(room), True)
    lawn = (ground == G["lawn"]) & ~closed
    out, corners = [], []

    def add(kind, line):
        if kind and len(line) > 1 and LineString(line).length > 2.5:
            out.append([kind, [[round(x, 1), round(y, 1)] for x, y in line]])

    for g, p in roads:
        if p["class"] not in ("residential", "tertiary", "living_street"):
            continue
        away = ROADS[p["class"]][1] / 2 + (WALK if ROADS[p["class"]][2] else 0) + 1.3
        for road in getattr(g, "geoms", [g]):
            for side in (-1, 1):
                run, owner, kind = [], None, None
                for at in np.arange(0, road.length, 1.5):
                    a, b = road.interpolate(at), road.interpolate(min(road.length, at + 0.5))
                    if a.distance(b) < 0.1:
                        continue
                    nx, ny = -(b.y - a.y) / a.distance(b) * side, (b.x - a.x) / a.distance(b) * side
                    x, y = a.x + nx * away, a.y + ny * away
                    near = int(centres.nearest(Point(x + nx * 6, y + ny * 6)))
                    ok = 1 <= x < WIDTH - 1 and 1 <= y < HEIGHT - 1 and lawn[int(y), int(x)] and \
                        centres.geometries[near].distance(Point(x, y)) < 26
                    if ok and near == owner:
                        run.append((x, y))
                        continue
                    add(kind, run)
                    if ok and run and math.dist(run[0], (x, y)) > 6 and \
                            all(math.dist((x, y), c) > 6 for c in corners):  # The border between two gardens.
                        corners.append((x, y))
                        border = []
                        for d in np.arange(0, 14, 1.0):
                            q = (x + nx * d, y + ny * d)
                            if not (1 <= q[0] < WIDTH - 1 and 1 <= q[1] < HEIGHT - 1) or not lawn[int(q[1]), int(q[0])]:
                                break
                            border.append(q)
                        add(kind or "fence", border)
                    owner = near if ok else None
                    run = [(x, y)] if ok else []
                    if ok:
                        b_ = houses[near]
                        kind = seeded("fence", b_["x"], b_["y"]).choices((None, "fence", "white", "hedge", "low_wall", "mesh"), (20, 20, 12, 26, 12, 10))[0]
                add(kind, run)
    return out


def back_gardens(ground, taken, buildings, paths):
    """The gardens south of the houses that face north, with their borders.

    Each is as wide as its house and half the way to the neighbours, and as long as the lawn, at
    most 32 metres. The borders are invented; they begin behind the terraces, so that one can
    walk along the row and into every garden.
    """
    free = (ground == G["lawn"]) & ~taken
    for line, room in paths:
        paint(free, line.buffer(room), False)
    row = [b for b in buildings if b.get("back") and b["form"] == "haus"]
    gardens, borders = [], []
    for b in row:
        foot = b["y"] + b["h"]
        beside = [o for o in row if o is not b and abs(o["y"] + o["h"] - foot) < 12]
        left = max((o["x"] + o["w"] for o in beside if o["x"] + o["w"] <= b["x"] + 1), default=-99)
        right = min((o["x"] for o in beside if o["x"] >= b["x"] + b["w"] - 1), default=9999)
        near, x0 = b["x"] - left < 14, max(b["x"] - 5, (b["x"] + left) / 2)
        next_, x1 = right - b["x"] - b["w"] < 14, min(b["x"] + b["w"] + 5, (b["x"] + b["w"] + right) / 2)
        # Garages beside the house may reach a little into the garden.
        cells = free[foot:min(HEIGHT, foot + 32), max(0, b["x"] + 1):b["x"] + b["w"] - 1]
        if cells.size == 0:
            continue
        open_ = cells[3:].all(axis=1)
        depth = 3 + (len(open_) if open_.all() else int(np.argmin(open_)))
        if depth < 9:
            continue
        gardens.append({"x0": x0, "x1": x1, "y0": foot, "y1": foot + depth, "doors": [b["x"] + d for d in doors_of(b)], "right": next_, "left": near})
    for a in gardens:
        rng = seeded("garden", int(a["x0"]), a["y0"])
        end = a["y1"] - 1
        a["kind"] = rng.choices(("hedge", "fence", "mesh", "white"), (40, 28, 22, 10))[0]
        other = next((o for o in gardens if o is not a and abs(o["x0"] - a["x1"]) < 0.1 and abs(o["y0"] - a["y0"]) < 12), None)
        if a["right"] and other:
            y = max(a["y0"], other["y0"]) + 5
            if end - y > 3:
                borders.append([a["kind"], [[round(a["x1"], 1), y], [round(a["x1"], 1), min(end, other["y1"] - 1)]]])
        if end - a["y0"] > 12:
            borders.append(["hedge" if rng.random() < 0.7 else a["kind"], [[round(a["x0"] + 0.6, 1), end], [round(a["x1"] - 0.6, 1), end]]])
    return gardens, [b for b in borders if LineString(b[1]).length > 2.5]


def furnish(gardens, put, things, blocked, hidden):
    """What stands in the back gardens: a terrace at the house, play and beds in the middle, the shed at the end."""
    for a in gardens:
        rng = seeded("furnish", int(a["x0"]), a["y0"])
        x0, x1, y0, y1 = a["x0"], a["x1"], a["y0"], a["y1"]
        wide = x1 - x0

        def place(kind, x, y, w, h):
            """Put a thing that takes w by h metres, if there is room for it."""
            room = np.s_[math.floor(y - h):math.ceil(y), math.floor(x - w / 2):math.ceil(x + w / 2)]
            if x - w / 2 < x0 + 0.8 or x + w / 2 > x1 - 0.8 or y > y1 - 1.5 or blocked[room].any() or not put(kind, x, y):
                return False
            blocked[room] = True
            return True

        def somewhere(kind, w, h, top, bottom):
            for _ in range(12):
                if top + h < bottom and place(kind, rng.uniform(x0 + 1 + w / 2, max(x0 + 1 + w / 2, x1 - 1 - w / 2)), rng.uniform(top + h, bottom), w, h):
                    return True
            return False

        # On the terrace, beside the door.
        for n, kind in enumerate(rng.choices(("table", "barbecue", "loungers"), (60, 20, 20))):
            for x in (a["doors"][0] + 3.4, a["doors"][0] - 3.4):
                spot = np.s_[y0 + 1:y0 + 4, math.floor(x - 2):math.ceil(x + 2)]
                if x0 + 2 < x < x1 - 2 and not hidden[y0 + 1:y0 + 6, math.floor(x - 2):math.ceil(x + 2)].any() and not any(abs(d - x) < 2.6 for d in a["doors"]):
                    things.append([kind, round(x, 2), y0 + 3.4])
                    blocked[spot] = True
                    break
        middle, end = y0 + 5, y1 - 1.5
        side = rng.choice((-1, 1))
        corner = x0 + 3.2 if side < 0 else x1 - 3.2
        if y1 - y0 > 14:
            place(rng.choices(("garden_shed", "greenhouse"), (70, 30))[0], corner, end, 4.4, 3) or \
                somewhere("garden_shed", 4.4, 3, end - 8, end)
            place("compost", x0 + 1.9 if side > 0 else x1 - 1.9, end - 0.2, 2, 2)
            for _ in range(rng.choice((1, 2, 2, 3))):
                somewhere("vegetables", 4.6, 3, (middle + end) / 2, end)
        for kind in rng.sample(("trampoline", "swing", "laundry", "sandpit", "table", "pool"), 2 if y1 - y0 > 14 else 1):
            somewhere(kind, 5.4, 4, middle, (middle + 2 * end) / 3)
        for _ in range(int((y1 - y0) / 6)):  # Beds along the borders.
            x = x0 + 2.1 if rng.random() < 0.5 else x1 - 2.1
            place(rng.choices(("flowerbed", "hydrangea", "raised_bed", "bush"), (40, 25, 20, 15))[0], x, rng.uniform(middle, end), 2.4, 1.6)
        for _ in range(rng.choice((1, 1, 2)) if wide > 7 else 1):
            somewhere(rng.choice(("blossom", "blossom", "tree")), 2, 2, middle + 4, end)
        # Trees of the aerial images stand only in the last third, so that the garden stays visible.
        blocked[int(y0):int(y0 + (y1 - y0) * 0.6), math.floor(x0):math.ceil(x1)] = True


def guard_rails():
    """Steel rails on both sides of the motorway and between its carriageways."""
    lanes, _ = motorway()
    wide = ROADS["motorway"][1] / 2
    around = unary_union([g.buffer(wide + 2, cap_style="flat") for g in lanes]).buffer(1).buffer(-1)
    out = [["guard_rail", ring] for p in polygons(around) for ring in (p.exterior, *p.interiors)]
    for a in lanes:
        for b in lanes:
            if a.centroid.y < b.centroid.y and 100 < a.length and 100 < b.length:
                pairs = [(q, b.interpolate(b.project(q))) for q in (a.interpolate(d) for d in range(0, int(a.length), 6))]
                middle = [((p.x + q.x) / 2, (p.y + q.y) / 2) for p, q in pairs if 9 < p.distance(q) < 18]
                if len(middle) > 3:
                    out.append(["guard_rail", LineString(middle)])
    return out


def walls(ground, taken, paths):
    """Fences, hedges and walls from the data, and pasture fences around the meadows."""
    out = []
    for g, p in load("infrastructure"):
        if p["class"] in ("wall", "retaining_wall", "hedge", "fence"):
            kind = "noise" if p.get("wall") == "noise_barrier" else {"wall": "low_wall", "retaining_wall": "stone", "fence": "mesh"}.get(p["class"], p["class"])
            lines = [r.exterior for r in polygons(g)] or getattr(g, "geoms", [g])
            out += [[kind, line] for line in lines]
    for g, p in load("land_use"):
        if p["class"] == "meadow" and g.area > 2500 and seeded("pasture", p["osm"].split("@")[0]).random() < 0.6:
            out += [["pasture", ring.exterior] for q in polygons(g.buffer(-2.5)) for ring in [q]]
    shut = taken | np.isin(ground, list(ROAD | {G[n] for n in ("water", "sidewalk", "path", "planks")}))
    for line, room in paths:
        paint(shut, line.buffer(room - 0.5), True)
    grown = shut.copy()
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        grown |= np.roll(shut, (dy, dx), (0, 1))
    result = []
    out += guard_rails() + [["pasture", LineString(line)] for line in valley()["fences"]]
    for kind, line in out:
        run = []
        for at in np.arange(0, line.length + 1, 1.5):
            q = line.interpolate(at)
            gate = kind == "pasture" and at % 60 < 5
            if 1 <= q.x < WIDTH - 1 and 1 <= q.y < HEIGHT - 1 and not grown[int(q.y), int(q.x)] and not gate:
                run.append((q.x, q.y))
                continue
            result.append([kind, run])
            run = []
        result.append([kind, run])
    return [[k, [[round(x, 1), round(y, 1)] for x, y in r]] for k, r in result if len(r) > 1]


def off_road(barriers, ground):
    """The barriers without the pieces that would stand on a road."""
    road = np.isin(ground, list(ROAD))
    out = []
    for kind, line in barriers:
        run = line[:1]
        for a, b in zip(line, line[1:]):
            if any(road[min(HEIGHT - 1, int(a[1] + (b[1] - a[1]) * t)), min(WIDTH - 1, int(a[0] + (b[0] - a[0]) * t))] for t in np.linspace(0, 1, 9)):
                out.append([kind, run])
                run = [b]
            else:
                run.append(b)
        out.append([kind, run])
    return [[kind, run] for kind, run in out if len(run) > 1]


def untangle(barriers):
    """Leave out the pieces that cross an earlier barrier or run right beside one."""
    out, done, tree, sorted_in = [], [], None, 0
    for kind, line in barriers:
        run = line[:1]
        own = []
        for a, b in zip(line, line[1:]):
            piece = LineString([a, b])
            others = ([done[i] for i in tree.query(piece.buffer(1.5))] if tree else []) + done[sorted_in:]

            def beside(o):
                (x0, y0), (x1, y1) = o.coords
                along = abs((b[0] - a[0]) * (x1 - x0) + (b[1] - a[1]) * (y1 - y0)) / (piece.length * o.length or 1)
                return o.distance(piece.centroid) < 1.5 and along > 0.7
            if piece.length and (any(o.crosses(piece) or beside(o) for o in others) or any(o.crosses(piece) for o in own)):
                out.append([kind, run])
                run = [b]
            else:
                run.append(b)
                own.append(piece)
        out.append([kind, run])
        done += [p for p in own if p.length]
        if len(done) - sorted_in > 60:  # Sorting them all for each barrier would take longer than looking at the last ones.
            tree, sorted_in = shapely.STRtree(done), len(done)
    return [[kind, run] for kind, run in out if len(run) > 1 and LineString(run).length > 2]


def road_marks(roads, bridges):
    """Zebra crossings, each with the direction and width of its street, and traffic lights.

    A light has the direction of the traffic that stops there, and a number: lights with
    different numbers are never green together. One light is kept for each way in.
    """
    streets = [(g, p) for g, p in roads if surface_of(p) == "asphalt" and p["class"] != "service"]
    zebras, lights = [], []
    for g, p in load("infrastructure"):
        if p["class"] not in ("crossing", "traffic_signals"):
            continue
        c = g.centroid
        if not (0 <= c.x < WIDTH and 0 <= c.y < HEIGHT):
            continue
        road, q = min(streets, key=lambda r: r[0].distance(c))
        if road.distance(c) > 8:
            continue
        at = road.project(c)
        a, b = road.interpolate(max(0, at - 1)), road.interpolate(min(road.length, at + 1))
        u, v = (b.x - a.x) / a.distance(b), (b.y - a.y) / a.distance(b)
        mark = [round(c.x, 1), round(c.y, 1), round(u, 3), round(v, 3), ROADS[q["class"]][1]]
        if p["class"] == "crossing":
            zebras.append(mark)
        elif p.get("traffic_signals") != "pedestrian":
            lights.append(mark)

    # Below the railway only one direction drives at a time; at a junction only one street.
    places = [((a + b) / 2, None) for a, b in bridges]
    out = {}
    for m in lights:
        bridge = next((x for x, _ in places if abs(m[0] - x) < 25), None)
        group = [o for o in lights if math.dist(o[:2], m[:2]) < 60 and (bridge is None or abs(o[0] - bridge) < 25)]
        cx, cy = (min(o[i] for o in group) / 2 + max(o[i] for o in group) / 2 for i in (0, 1))
        x, y, u, v, width = m
        if (cx - x) * u + (cy - y) * v < 0:
            u, v = -u, -v
        number = int(v < 0) if bridge is not None else int(abs(u) > abs(v))
        key = (round(cx), abs(u) > abs(v), u + v > 0)
        if key not in out or math.dist((x, y), (cx, cy)) < math.dist(out[key][:2], (cx, cy)):
            out[key] = [x, y, u, v, width, number]
    return zebras, sorted(out.values())


def pitches():
    """Sports grounds as [sport, centre, direction of the long side, length, width]."""
    out = []
    for g, p in load("land_use"):
        if p["class"] == "pitch":
            ring = list(g.minimum_rotated_rectangle.exterior.coords)
            a, b = max(zip(ring, ring[1:]), key=lambda e: math.dist(*e))
            long, c = math.dist(a, b), g.minimum_rotated_rectangle.centroid
            wide = g.minimum_rotated_rectangle.area / long
            out.append([p.get("sport", "soccer")] + [round(v, 3) for v in (c.x, c.y, (b[0] - a[0]) / long, (b[1] - a[1]) / long, long, wide)])
    return out


def bridge_rails(roads, ground):
    """Walls beside the streets and handrails beside the paths where they cross a stream."""
    out = []
    for line, half in streams():
        for g, p in roads:
            width = ROADS[p["class"]][1]
            street = surface_of(p) == "asphalt"
            others = unary_union([o.buffer(ROADS[q["class"]][1] / 2 + (0.8 if surface_of(q) == "asphalt" else 0)) for o, q in roads if o is not g and o.distance(line) < 30]) \
                if g.intersects(line) else None
            cross = g.intersection(line)
            for at in getattr(cross, "geoms", [cross]):
                if at.is_empty or at.geom_type != "Point":
                    continue
                (ux, uy), (vx, vy) = (direction(o, at) for o in (g, line))
                sine = abs(ux * vy - uy * vx)
                if sine < 0.5:
                    continue
                reach = half / sine + (1.8 if street else 1)
                pair = []
                # Outside the village there is no pavement.
                paved = ROADS[p["class"]][2] and (ground[int(at.y) - 9:int(at.y) + 10, int(at.x) - 9:int(at.x) + 10] == G["sidewalk"]).any()
                # A wall stands right beside the street, so that no water shows between them.
                off = width / 2 + (WALK if paved else 0) + (0.4 if street else 0.3)
                own = g.buffer(width / 2 + (1.5 if paved else 0.2 if street else 0.1))
                for side in (-1, 1):
                    for more in (0, 0.5, 1, 1.5):  # Beside a way that bends, a straight rail needs more room.
                        out_by = side * (off + more)
                        # On a crossing at an angle the water leaves the bridge a bit further along.
                        lean = out_by * (ux * vx + uy * vy) / (ux * vy - uy * vx)
                        x, y = at.x - uy * out_by + ux * lean, at.y + ux * out_by + uy * lean
                        rail = LineString([(x - ux * reach, y - uy * reach), (x + ux * reach, y + uy * reach)])
                        cells = [rail.interpolate(k / 16, normalized=True) for k in range(17)]
                        inside = [c for c in cells if 0 <= c.x < WIDTH and 0 <= c.y < HEIGHT]
                        if not rail.intersects(own) and (street or not any(ground[int(c.y), int(c.x)] in ROAD for c in inside)):
                            if not rail.intersects(others):
                                pair.append(["parapet" if street else "handrail", points(rail)])
                            break
                if len(pair) == 2:  # At a junction there is no room for a bridge with two sides.
                    out += pair
    return out


def middles_of_walls(rails):
    """The middle of every wall beside a street that crosses a stream."""
    return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] for kind, (a, b) in rails if kind == "parapet"]


def direction(line, at):
    s = line.project(at)
    a, b = line.interpolate(max(0, s - 1)), line.interpolate(min(line.length, s + 1))
    d = a.distance(b) or 1
    return (b.x - a.x) / d, (b.y - a.y) / d


def goals(grounds):
    """Two goals for every football pitch: middle of the goal line and direction out of the pitch."""
    out = []
    for sport, x, y, u, v, long, _ in grounds:
        if sport == "soccer":
            for way in (1, -1):
                far = (long / 2 - 1.25) * way  # The renderer draws the lines so far inside.
                out.append([round(x + u * far, 2), round(y + v * far, 2), round(u * way, 3), round(v * way, 3)])
    return out


def keep_clear():
    """Where no trees grow: on the motorway, below its viaducts and between the solar panels."""
    lanes, _ = motorway()
    wide = ROADS["motorway"][1] / 2
    decks = [shapely.Polygon([*[(x, y - wide - 2) for x, y in a.coords], *[(x, y + wide + 14) for x, y in reversed(b.coords)]]) for a, b in viaducts()]
    panels = unary_union([g for g, p in load("infrastructure") if p["class"] == "generator" and not TOWN]).convex_hull.buffer(4)
    return raster(unary_union([g.buffer(wide + 4) for g in lanes] + decks + [panels] + [shapely.Polygon(r).buffer(2) for k in ("sand", "concrete") for r in valley()[k]]))


# Factories that the southern edge of the first map cut off, and how many random numbers their
# gardens took. They are skipped, so that everything after them in the village stays where it was.
CUT = {(252, 1506): 6, (231, 1527): 6, (203, 1513): 68, (223, 1519): 6, (197, 1526): 4}


def plant(ground, taken, roads, rails, paths, driven, buildings, barriers, lights, zebras, village, edges, gardens):
    """Trees, bushes and street furniture, as [kind, x, y] with the foot of each in metres."""
    things = []
    hidden = taken  # by buildings

    def paved_plot(x, y):
        return TOWN and oldtown.wall().contains(Point(x, y))

    taken = taken.copy()
    for b in buildings:  # Nothing stands in front of a door or a gate.
        for door in doors_of(b) if b["form"] != "haus" or not b.get("wing") else []:
            x, y = b["x"] + door, b["y"] + b["h"]
            taken[y:y + 3, max(0, math.floor(x - 1)):max(0, math.ceil(x + 1))] = True
            if b.get("back"):
                taken[max(0, b["y"] - 3):b["y"], max(0, math.floor(x - 1)):max(0, math.ceil(x + 1))] = True
    fenced, tracks = np.zeros_like(taken), np.zeros_like(taken)
    for _, line in barriers:
        paint(fenced, LineString(line).buffer(0.8), True)
    blocked = taken | np.isin(ground, list(ROAD | {G[n] for n in ("water", "sidewalk", "path", "planks")}))
    for g, _ in rails:
        paint(tracks, g.buffer(7), True)
    blocked |= tracks | keep_clear()
    for line, room in paths:
        paint(blocked, line.buffer(room), True)
    blocked |= fenced
    frames = goals(pitches())
    for x, y, u, v in frames:
        paint(blocked, LineString([(x - u, y - v), (x + 3 * u, y + 3 * v)]).buffer(5, cap_style="flat"), True)

    posts, read = [], 0
    end = HEIGHT

    def signposts():
        """The signs and lights among the things so far."""
        nonlocal read
        posts.extend(t for t in things[read:] if t[0] in ("place_sign", "traffic_light", "street_sign", *TRAFFIC_SIGNS))
        read = len(things)
        return posts

    def put(kind, x, y, room=0):
        cx, cy = math.floor(x), math.floor(y)
        if not (room <= cx < WIDTH - room and room <= cy < end - room):
            return False
        if blocked[cy - room:cy + room + 1, cx - room:cx + room + 1].any() or blocked[max(0, int(y - 0.1)), cx]:
            return False
        if kind in ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom") and \
                any(abs(t[1] - x) < 4.5 and 0 < y - t[2] < 8 for t in signposts()):
            return False  # It would hide the sign behind it.
        if kind in ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom") and any(abs(g[0] - x) < 7 and 0 < y - g[1] < 9 for g in frames):
            return False  # Or the goal.
        blocked[cy, cx] = True
        things.append([kind, round(float(x), 2), round(float(y), 2)])
        return True

    for kind, x, y, u, v in loose_ends():
        if kind == "spring":
            things.append([kind, round(x, 2), round(y + 2.6, 2)])
        blocked[int(y) - 4:int(y) + 4, int(x) - 4:int(x) + 5] = True
    for (g, _), (cut, _) in zip(load("water"), waters()):
        if g is not cut and not g.equals(cut):  # Nothing hides the way of the water in its pipe.
            for x, y, *_ in shapely.get_coordinates(g.difference(cut.buffer(0.1))):
                blocked[int(y) - 4:int(y) + 4, int(x) - 4:int(x) + 5] = True

    no_go = ROAD | {G["water"], G["path"], G["planks"]}
    stops = []
    for g, p in load("infrastructure"):
        c = g.centroid
        if p["class"] in ("parking", "wall", "retaining_wall", "hedge", "fence", "crossing", "traffic_signals", "gate", "dam", "generator") or not (0 <= c.x < WIDTH and 0 <= c.y < HEIGHT):
            continue
        if p["class"] == "bus_stop":
            stops.append((c, p["name"]))
            continue
        spots = [(c.x + dx, c.y + dy) for dx in range(-8, 9) for dy in range(-8, 9)]
        spots = [(x, y) for x, y in spots if 1 <= x < WIDTH - 1 and 1 <= y < HEIGHT - 1 and not taken[int(y), int(x)]
                 and not {int(v) for v in ground[int(y) - 1:int(y) + 1, int(x) - 1:int(x) + 2].flat} & no_go]
        if spots:
            put(p["class"], *min(spots, key=lambda s: math.dist(s, (c.x, c.y))))

    stops += [(Point(x, y), name) for x, y, name in more_stops()]

    def beside(x, y, u, v, width, along=0, reach=5):
        """The first free square beside a street, seen from a point on it."""
        for far in np.arange(width / 2 + 0.8, width / 2 + reach, 0.4):
            a, b = round(float(x - v * far + u * along), 2), round(float(y + u * far + v * along), 2)
            if 1 <= a < WIDTH - 1 and 1 <= b < HEIGHT - 1 and not taken[int(b), int(a)] and not tracks[int(b), int(a)] and \
                    not hidden[int(b):int(b) + 4, int(a)].any() and \
                    not {int(ground[int(b), int(a)]), int(ground[int(b - 0.1), int(a)])} & no_go:
                return a, b
        return None

    for c, name in stops:
        # On its side of the street, at the kerb.
        line, width = min(((line, ROADS[p["class"]][1]) for g, p in roads if p["class"] in PAVED for line in getattr(g, "geoms", [g])),
                          key=lambda l: l[0].distance(c))
        at = line.project(c)
        a, b = line.interpolate(max(0, at - 0.5)), line.interpolate(min(line.length, at + 0.5))
        d = a.distance(b)
        u, v = (b.x - a.x) / d, (b.y - a.y) / d
        side = 1 if (c.y - a.y) * u - (c.x - a.x) * v > 0 else -1
        middle = line.interpolate(at)
        spots = [t for along in range(-6, 7) if (t := beside(middle.x, middle.y, u * side, v * side, width, along))]
        if spots:
            x, y = min(spots, key=lambda t: math.dist(t, (c.x, c.y)))
            things.append(["bus_stop", x, y, name])
            blocked[int(y) - 1:int(y) + 2, int(x) - 1:int(x) + 2] = True

    for x, y, u, v, width, number in lights:
        # On the right, as near to the stop line as the junction leaves room.
        spots = [t for along in range(-6, 13, 2) if (t := beside(x, y, u, v, width, along, 14))]
        if spots:
            spot = min(spots, key=lambda t: math.dist(t, (x - v * (width / 2 + 1), y + u * (width / 2 + 1))))
            things.append(["traffic_light", round(spot[0], 2), round(spot[1], 2), number])
            blocked[int(spot[1]), int(spot[0])] = True

    # Place name signs where the through roads leave the village.
    for g, p in roads:
        if p["class"] == "tertiary":
            for line in getattr(g, "geoms", [g]):
                inside = None
                for at in np.arange(0, line.length, 2):
                    q = line.interpolate(at)
                    if not (30 < q.x < WIDTH - 30 and 30 < q.y < HEIGHT - 30):
                        continue
                    now = bool(village[int(q.y), int(q.x)])
                    if inside is not None and now != inside and (320 if HOME else 30) < q.x < OLD_EAST - 30 and \
                            all(math.dist((q.x, q.y), t[1:3]) > 120 for t in things if t[0] == "place_sign"):
                        n = line.interpolate(at + 1)
                        d = q.distance(n) or 1
                        if spot := beside(q.x, q.y, (n.x - q.x) / d, (n.y - q.y) / d, 9.5):
                            things.append(["place_sign", round(spot[0], 2), round(spot[1], 2), *([] if HOME else [NAME])])
                            blocked[int(spot[1]) - 1:int(spot[1]) + 1, int(spot[0]) - 3:int(spot[0]) + 4] = True
                    inside = now

    def clear(x, y, country=False):
        if tracks[int(y), int(x)] or fenced[int(y), int(x)] or any(abs(t[1] - x) < 3 and abs(t[2] - y) < 3 for t in things):
            return False
        return not blocked[int(y), int(x)] or ground[int(y), int(x)] == G["sidewalk"] and not taken[int(y), int(x)] if not country \
            else not village[int(y), int(x)] and not blocked[int(y), int(x)]

    for t in signs(roads, zebras, lights, beside, clear):
        things.append(t)
        blocked[int(t[2]), int(t[1])] = True

    # Cars in the car parks and in front of the garages.
    parked = np.zeros_like(taken)

    def park(x, y):
        room = np.s_[math.floor(y - 6.5):math.ceil(y), math.floor(x - 2):math.ceil(x + 2)]
        if (hidden | parked | fenced)[room].any() or any(abs(t[1] - x) < 2.5 and -1 < y - t[2] + 1 < 7 for t in things):
            return
        parked[room] = blocked[room] = True
        things.append(["car", round(float(x), 2), round(float(y), 2)])

    lanes = unary_union([g.buffer(ROADS[p["class"]][1] / 2) for g, p in roads if p["class"] in PAVED | {"service"}])
    for g, p in load("infrastructure"):
        if p["class"] == "parking":
            x0, y0, x1, y1 = g.buffer(-1.5).bounds if not g.buffer(-1.5).is_empty else (0, 0, 0, 0)
            for y in np.arange(y0 + 5, y1, 11):
                for x in np.arange(x0 + 2.5, x1 - 2, 4.6):
                    if 3 < x < WIDTH - 3 and 6 < y < HEIGHT - 1 and seeded("car", int(x), int(y)).random() < 0.45 and \
                            g.contains(shapely.box(x - 2, y - 3.5, x + 2, y)) and \
                            not lanes.intersects(shapely.box(x - 1.5, y - 3.5, x + 1.5, y)) and not taken[int(y) - 4:int(y) + 1, int(x) - 2:int(x) + 3].any():
                        park(x, y)
    for b in buildings:
        if b["form"] == "garage" and (b["x"], b["y"]) in driven and seeded("drive", b["x"], b["y"]).random() < (0.6 if b.get("back") else 0.4):
            x, y = b["x"] + b["w"] / 2, b["y"] + b["h"] + 6
            if 3 < x < WIDTH - 3 and y < HEIGHT - 1:
                room = np.s_[b["y"] + b["h"]:int(y) + 2, int(x) - 2:int(x) + 2]
                if b.get("back"):  # The gate is on the far side.
                    y = b["y"] - 1.9
                    room = np.s_[max(0, int(y - 6)):b["y"], int(x) - 2:int(x) + 2]
                # Behind the garage only where its drive leads there; else the car would stand on the lawn.
                if not np.isin(ground[room], list(no_go | {G["sidewalk"]})).any() and \
                        (not b.get("back") or edges[int(y - 3), int(x), -1] < 128):
                    park(x, y)

    for x, y, r in islands():
        for n, kind in enumerate(("bush", "hydrangea", "box", "bush", "hydrangea", "box", "bush")):
            d, turn = (0, 0) if not n else (r * 0.55, n * math.tau / 6)
            things.append([kind, round(x + d * math.cos(turn), 2), round(y + 0.4 + d * math.sin(turn), 2)])
        paint(blocked, Point(x, y).buffer(r), True)

    # Lamps along the streets of the village.
    def lamp_fits(q, room):
        return all(math.dist((q.x, q.y), t[1:3]) > room + 6 for t in things if t[0] in ("street_sign", "zone30"))

    for g, p in roads:
        if p["class"] not in ("residential", "tertiary", "living_street", "plaza"):
            continue
        for line in getattr(g, "geoms", [g]):
            for at in range(12, int(line.length), 34):
                at = next((k for k in (at, at + 4, at - 4) if k < line.length - 1 and lamp_fits(line.interpolate(k), 4)), at)
                a, b = line.interpolate(at), line.interpolate(at + 0.5)
                off = (ROADS[p["class"]][1] / 2 + 1.1) * 2
                x, y = a.x - (b.y - a.y) * off, a.y + (b.x - a.x) * off
                if 0 <= x < WIDTH and 0 <= y < HEIGHT and all(math.dist((x, y), c[:2]) > c[2] for c in islands()) and not taken[int(y), int(x)] and int(ground[int(y), int(x)]) not in no_go \
                        and int(ground[max(0, int(y - 0.1)), int(x)]) not in no_go \
                        and not tracks[int(y), int(x)] and all(math.dist((x, y), t[1:3]) > 2.5 for t in things):
                    if not blocked[int(y), int(x)] or ground[int(y), int(x)] == G["sidewalk"]:
                        things.append(["street_lamp", round(x, 2), round(y, 2)])
                        blocked[int(y), int(x)] = True

    # From here on nothing stands at the very edge of water, roads and pavements either.
    blocked |= (edges < 128 + np.array([10, 16, 12, 12])).any(axis=2)
    blocked |= ground == G["pitch"]

    furnish(gardens, put, things, blocked, hidden)

    # Pools and trees that the aerial images show. Trees keep away from each other in reality
    # already, so they only have to find a free place.
    seen = aerial_facts()
    for x, y, kind in seen["pools"]:
        spots = [(x + dx, y + dy) for dx in range(-6, 7) for dy in range(-6, 7)]
        spots = [(a, b) for a, b in spots if not blocked[int(b) - 3:int(b) + 1, int(a) - 2:int(a) + 3].any()]
        if spots:
            a, b = min(spots, key=lambda s: math.dist(s, (x, y)))
            things.append(["pool" if kind == "round" else "pool_square", round(a, 2), round(b, 2)])
            blocked[int(b) - 4:int(b) + 2, int(a) - 3:int(a) + 4] = True
    # The valley was added later. It has its own luck, and what belongs to a house of the village
    # stays north of the old edge, so that nothing in the village moves.
    # The same goes for the east.
    luck_of = [random.Random(7 if HOME else 464), random.Random(170), random.Random(277)]
    for x, y, needles in seen["trees"]:
        rng = luck_of[y >= VILLAGE]
        if paved_plot(x, y) and ground[y, x] == G["yard"] and seeded("town tree", x, y).random() > 0.25:
            continue
        if ground[min(HEIGHT - 1, y), min(WIDTH - 1, x)] != G["forest"]:
            put("spruce" if needles else rng.choices(("tree", "blossom", "bush"), (74, 8, 18))[0], x + rng.random(), y + rng.random())
    for b in buildings:  # Bushes at the corners of the houses.
        rng, end = (luck_of[1], HEIGHT) if b["y"] >= VILLAGE - 40 else (luck_of[0], VILLAGE)
        far = OLD_EAST
        if b["x"] + b["w"] > OLD_EAST:
            rng, end, far = luck_of[2], HEIGHT, WIDTH
        if b["y"] >= VILLAGE - 40 and b["x"] + b["w"] <= OLD_EAST:
            for _ in range(CUT.get((b["x"], b["y"]), 0)):
                luck_of[0].getrandbits(32)
        if b["form"] in ("haus", "scheune") and not paved_plot(b["x"], b["y"] + b["h"]):
            for x in (b["x"] - 1, b["x"] + b["w"] + 1):
                if rng.random() < 0.4:
                    put("bush", x, b["y"] + b["h"] + rng.random())
            if b.get("back"):
                continue
            if b["form"] == "haus" and not b.get("wing"):  # The front garden
                doors = doors_of(b)
                for at in np.arange(1.2, b["w"] - 1, 2.2):
                    if rng.random() < 0.5 and all(abs(at - d) > 1.9 for d in doors):
                        put(rng.choices(("hydrangea", "box", "bush", "thuja"), (38, 30, 24, 8))[0], b["x"] + at, b["y"] + b["h"] + 1.3 + rng.random() * 0.5)
                if rng.random() < 0.4:
                    x, y = b["x"] + b["w"] + 2.6, b["y"] + b["h"] - rng.random()
                    if 3 < x < far - 3 and y < end - 1 and not blocked[int(y), int(x) - 2:int(x) + 3].any():
                        put("bins", x, y)
                        blocked[int(y), int(x) - 2:int(x) + 3] = True
            if b["form"] == "haus" and not b.get("wing"):  # Life in the garden behind and beside the house.
                for _ in range(rng.choice((1, 2, 2, 3))):
                    kind = rng.choices(("flowerbed", "vegetables", "table", "trampoline", "laundry", "woodpile", "garden_shed", "swing"),  # invented
                                       (30, 18, 14, 9, 8, 9, 8, 4))[0]
                    for _ in range(6):
                        x, y = b["x"] + rng.uniform(-7, b["w"] + 7), b["y"] + rng.uniform(-9, b["h"] + 6)
                        if 3 < x < far - 3 and 3 < y < end - 3 and ground[int(y), int(x)] == G["lawn"] and put(kind, x, y, 2):
                            blocked[int(y) - 2:int(y) + 2, int(x) - 2:int(x) + 3] = True
                            break
    end = HEIGHT
    scrub = np.zeros(ground.shape, bool)
    for g, p in load("land"):
        if p["class"] == "tree":
            put("tree", g.x, g.y)
        elif p["class"] == "tree_row":
            for at in range(0, int(g.length), 9):
                q = g.interpolate(at)
                put("tree", q.x, q.y)
        elif p["class"] == "scrub":
            paint(scrub, g, True)
    spots = [(luck_of[0], x, y) for y in range(1, HEIGHT - 5, 5) for x in range(1, OLD_EAST - 5, 5)]
    spots += [(luck_of[2], x, y) for y in range(1, HEIGHT - 5, 5) for x in range(OLD_EAST - 2, WIDTH - 5, 5)]
    # Around the lake there was only a field before, which took three numbers for each square.
    lakeside = raster(shapely.Polygon(east()["lake"]).buffer(60))
    for rng, x, y in spots:
        if rng is luck_of[0] and lakeside[y, x]:
            for _ in range(3):
                rng.random()
            rng = luck_of[2]
        px, py = x + rng.random() * 4, y + rng.random() * 4
        code, wild = GROUND[ground[int(py), int(px)]], scrub[int(py), int(px)]
        luck = rng.random()
        if code == "forest" and luck < 0.85:
            put(rng.choices(("tree", "spruce", "bush"), (66, 24, 10))[0], px, py, 1)
        elif wild and luck < 0.6:
            put(rng.choices(("bush", "tree"), (65, 35))[0], px, py)
        elif code == "lawn":
            if luck < 0.05:
                put("bush", px, py)
    near_water = neighbours(ground == G["water"]) > 0
    luck_of = random.Random(30 if HOME else 465), random.Random(278)
    brook = raster(unary_union([line for line, half in streams() if half > 1.5]).buffer(5))
    mooring = unary_union([box_of(*q).buffer(10) for q in (east()["slipway"], *east()["jetties"])]
                          + [shapely.box(x0, 0, x1, 1700) for x0, x1, _ in [east()["beach"]]])
    mooring = raster(mooring)  # Here boats and swimmers go into the water.
    for y, x in zip(*np.nonzero(near_water & np.isin(ground, list(GREEN)))):
        rng = luck_of[int(x >= OLD_EAST or lakeside[y, x])]
        if lakeside[y, x] and mooring[y, x]:
            continue
        luck = rng.random()
        if brook[y, x]:  # Plants of one kind stand together along the Mühlenbach.
            kind = ("reeds", "iris", "butterbur", "reeds", "fern", "iris")[int(x // 9 * 7 + y // 9 * 5) % 6]
            if luck < 0.3:
                put(kind, x + 0.5, y + 0.9)
            elif luck < 0.36:
                put("boulder", x + 0.5, y + 0.9)
            elif luck < 0.4:
                put(rng.choice(("pollard", "pollard", "ivy_tree", "tree")), x + 0.5, y + 0.9)
            elif luck < 0.407:
                put("hollow_tree", x + 0.5, y + 0.9)
        elif luck < 0.12:
            put("reeds", x + 0.5, y + 0.9)
        elif luck < 0.128:
            put("willow", x + 0.5, y + 0.9)
    decorate(things, ground, blocked, hidden, fenced, taken, buildings, gardens)
    columns = {}  # The houses by what they cover from west to east, 32 metres each
    for o in buildings:
        for u in range(int(o["x"] - 1) // 32, int(o["x"] + o["w"] + 1) // 32 + 1):
            columns.setdefault(u, []).append(o)
    things[:] = [t for t in things if not on_roof(t, columns.get(int(t[1]) // 32, ()))]
    return sorted(things, key=lambda t: (t[2], t[1]))


# Decoration of the gardens: how often, and how many metres wide and deep.
DECORATION = {
    "gnome": (15, 1, 1), "bird_house": (14, 1, 1), "bird_bath": (11, 2, 1), "windmill": (10, 1, 1), "lantern": (10, 1, 1), "pond": (8, 5, 3),
    "garden_bench": (9, 3, 1), "rose_arch": (6, 4, 1), "sundial": (5, 1, 1), "canopy_swing": (6, 4, 2), "fire_bowl": (6, 2, 1), "hammock": (5, 5, 1),
}


# How high the pictures of things are that are lower than a house, in metres.
SMALL = {"laundry": 3.5, "trampoline": 3.8, "table": 4.5, "swing": 4, "pool": 4, "pool_square": 7.3, "sandpit": 2.5, "garden_shed": 4.8,
       "greenhouse": 4.3, "woodpile": 2.6, "bins": 2.4, "bins_two": 2.4, "bins_three": 2.4, "bin_shed": 2.6, "water_butt": 2.3,
       "gnome": 2, "bird_house": 3.6, "bird_bath": 2.1, "lantern": 2.1, "windmill": 3, "sundial": 2.3, "fire_bowl": 1.8, "barbecue": 3.1,
       "loungers": 3.5, "canopy_swing": 4, "hammock": 2.8, "garden_bench": 2.1, "rose_arch": 4.4, "raised_bed": 2, "compost": 2.4,
       "flowerbed": 2.3, "vegetables": 3, "pond": 3, "planter": 2.1, "box": 2.3}


def on_roof(thing, buildings):
    """Is a low thing so close behind a building that only its top would show above the roof, as if it stood on it?"""
    kind, x, y = thing[:3]
    if kind not in SMALL:
        return False
    for b in buildings:
        if not b["x"] - 1 < x < b["x"] + b["w"] + 1 or not y <= b["y"] + b["h"]:
            continue
        # So far the picture of the building reaches up behind its ground plan.
        rise = 1.6 if b["form"] == "garage" else 2.1 if b["form"] == "halle" else \
            (3.9 if b["shape"] == "flat" else 4.1 if b["ridge"] == "front" else 4.6) + 1.5 * (b["floors"] - 1)
        covered = y - (b["y"] - rise)
        if 0.2 * SMALL[kind] < covered < SMALL[kind]:
            return True
    return False


def decorate(things, ground, blocked, hidden, fenced, taken, buildings, gardens):
    """Bins at the houses and small things in their gardens; which house has what is invented.

    It comes last and each house has its own luck, so that nothing else moves.
    """
    blocked = blocked.copy()
    streets = np.isin(ground, list(ROAD | {G["sidewalk"], G["path"], G["water"]}))
    near = {}
    for t in things:
        near.setdefault((int(t[1]) // 8, int(t[2]) // 8), []).append(t)

    def alone(x, y, w):
        """Is nothing else here? Things are drawn upwards from their foot, trees far more so."""
        for v in range(int(y) // 8 - 1, int(y) // 8 + 3):
            for u in range(int(x) // 8 - 1, int(x) // 8 + 2):
                for kind, a, b, *_ in near.get((u, v), ()):
                    low = kind in ("bush", "hydrangea", "box", "thuja", "flowerbed")
                    if abs(a - x) < w / 2 + (1.2 if low else 2.4) and -(1.5 if low else 3) < b - y < (2.2 if low else 5):
                        return False
        return True

    def fits(x, y, w, h):
        room = np.s_[math.floor(y - h):math.ceil(y), math.floor(x - w / 2):math.ceil(x + w / 2)]
        x0, x1 = math.floor(x - w / 2), math.ceil(x + w / 2)
        return 3 < x0 and x1 < WIDTH - 3 and 5 < y < HEIGHT - 8 and not blocked[room].any() and not hidden[int(y):int(y) + 5, x0:x1].any() \
            and np.isin(ground[room], (G["lawn"],) if TOWN else (G["lawn"], G["yard"])).all() and alone(x, y, w)

    def add(kind, x, y, w, h):
        t = [kind, round(float(x), 2), round(float(y), 2)]
        things.append(t)
        near.setdefault((int(x) // 8, int(y) // 8), []).append(t)
        blocked[math.floor(y - h):math.ceil(y), math.floor(x - w / 2):math.ceil(x + w / 2)] = True

    for b in buildings:
        if b["form"] != "haus" or b.get("wing"):
            continue
        rng = seeded("decoration", b["x"], b["y"])
        left, right, foot = b["x"], b["x"] + b["w"], b["y"] + b["h"]
        if not any(t[0] == "bins" and left - 6 < t[1] < right + 6 and b["y"] < t[2] < foot + 3
                   for v in range(b["y"] // 8 - 1, foot // 8 + 2) for u in range(left // 8 - 2, right // 8 + 2) for t in near.get((u, v), ())):
            # Beside the house, on the side of the door if there is room, else at the corner of the front.
            kinds = (("bins", 4), ("bin_shed", 4), ("bins_three", 3), ("bins_two", 2))
            first = rng.choices(kinds, (30, 20, 35, 15))[0]
            door = (doors_of(b) or [b["w"] / 2])[0]
            sides = sorted((-1, 1), key=lambda s: abs((0 if s < 0 else b["w"]) - door))
            spots = [(kind, w, left - w / 2 - 0.3 if s < 0 else right + w / 2 + 0.3, foot - back)
                     for kind, w in (first, *kinds[2:]) for s in sides for back in (0.3, 1.5, 3, 5, 7) if back < b["h"] or back == 0.3]
            spots += [(kind, w, left + w / 2 + 0.2 if s < 0 else right - w / 2 - 0.2, foot + 1) for kind, w in kinds[2:] for s in sides
                      if abs((w / 2 if s < 0 else b["w"] - w / 2) - door) > w / 2 + 1.6]
            for kind, w, x, y in spots:
                if fits(x, y, w, 1):
                    add(kind, x, y, w, 1)
                    break
        if rng.random() < 0.4:
            for x in rng.sample((left - 0.9, right + 0.9), 2):  # Below the downpipe
                if fits(x, foot - 0.2, 1, 1):
                    add("water_butt", x, foot - 0.2, 1, 1)
                    break
        if not b.get("back") and rng.random() < 0.5:
            for door in doors_of(b)[:1]:
                for x in (left + door - 2, left + door + 2):
                    if left < x < right and not (taken | hidden | fenced | streets)[foot, math.floor(x - 0.4):math.ceil(x + 0.4)].any() and alone(x, foot + 0.7, 0.4):
                        add("planter", x, foot + 0.7, 0.8, 0.7)
        deep = next((a["y1"] - foot - 1 for a in gardens if a["y0"] == foot and a["x0"] < left + 1 < a["x1"]), 9)
        for kind in rng.choices(list(DECORATION), [often for often, _, _ in DECORATION.values()], k=rng.choice((2, 3, 3, 4))):
            _, w, h = DECORATION[kind]
            for _ in range(14):
                x, y = rng.uniform(left - 6, right + 6), rng.uniform(b["y"] + 1, foot + max(5, deep))
                if fits(x, y, w, h):
                    add(kind, x, y, w, h)
                    break


def reachable(ground, taken, roads):
    """The squares a car can reach from the village without leaving the roads."""
    open_road = np.isin(ground, list(ROAD)) & ~taken
    fits = np.ones_like(open_road)
    padded = np.pad(open_road, 1)
    for dy, dx in ((0, 0), (0, 1), (1, 0), (1, 1)):  # A car is less than two metres wide.
        fits &= padded[dy + 1:dy + 1 + HEIGHT, dx + 1:dx + 1 + WIDTH]
    ys, xs = np.nonzero(fits)
    through = unary_union([g for g, p in roads if p["class"] == ("secondary" if TOWN else "tertiary")])
    middle = through.interpolate(through.project(Point(OLD_EAST / 2, VILLAGE / 2)))
    start = min(zip(ys, xs), key=lambda c: (c[0] - middle.y) ** 2 + (c[1] - middle.x) ** 2)
    seen = np.zeros_like(fits)
    seen[start] = True
    queue = deque([start])
    while queue:
        y, x = queue.popleft()
        for a, b in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= a < HEIGHT and 0 <= b < WIDTH and fits[a, b] and not seen[a, b]:
                seen[a, b] = True
                queue.append((a, b))
    return seen, fits, (int(start[1]) + 1, int(start[0]) + 1)


def rail_bridges(roads, rails):
    """Where the railway runs over a street instead of crossing it on the level."""
    if UELZEN:  # Here every street crosses the railway on the level.
        return []
    if TOWN:  # Here it runs on a bank, as the aerial images show, and only one service road crosses it.
        return town_bridges(roads, rails)
    xs = [q.x for rail, p in rails if any("is_bridge" in f["values"] for f in p.get("rail_flags", []))
          for road, r in roads if r["class"] == "tertiary" and road.intersects(rail)
          for q in getattr(road.intersection(rail), "geoms", [road.intersection(rail)])]
    out = []
    for x in sorted(x for x in xs if 0 <= x < WIDTH):
        if out and x - out[-1][-1] < 25:
            out[-1].append(x)
        else:
            out.append([x])
    return [[round(xs[0] - 7), round(xs[-1] + 7)] for xs in out]


def town_bridges(roads, rails):
    """The bridges over the streets and paths of the town: from x to x and from y to y, over all the tracks there."""
    seen = []
    for road, r in roads:
        if r["class"] in ("service", "motorway") or road.centroid.x > WIDTH - OVERLAP:
            continue
        half = half_width(r) if r["class"] not in ROADS else ROADS[r["class"]][1] / 2
        for rail, _ in rails:
            q = road.intersection(rail)
            seen += [(p.x, p.y, half) for p in getattr(q, "geoms", [q]) if not p.is_empty and 0 <= p.x < WIDTH - OVERLAP]
    out = []
    for x, y, half in sorted(seen):
        box = [x - half - 1, x + half + 1, y, y]
        near = next((o for o in out if box[0] < o[1] + 3 and abs(y - (o[2] + o[3]) / 2) < 60), None)
        if near:
            near[:] = [min(near[0], box[0]), max(near[1], box[1]), min(near[2], y), max(near[3], y)]
        else:
            out.append(box)
    return [[round(a), round(b), round(c - 4), round(d + 4)] for a, b, c, d in out]


def drains(roads):
    """Gullies in the gutter, on both sides in turn, as [x, y, direction of the street]."""
    out = []
    streets = [(g, p) for g, p in roads if ROADS[p["class"]][2]]
    everything = unary_union([g.buffer(ROADS[p["class"]][1] / 2) for g, p in roads if surface_of(p) == "asphalt"])
    for g, p in streets:
        for line in getattr(g, "geoms", [g]):
            for n, at in enumerate(np.arange(8, line.length - 2, 16)):
                a, b = line.interpolate(at), line.interpolate(at + 0.5)
                u, v = (b.x - a.x) * 2, (b.y - a.y) * 2
                off = (ROADS[p["class"]][1] / 2 - 0.35) * (1 if n % 2 else -1)
                q = Point(a.x - v * off, a.y + u * off)
                if 0 <= q.x < WIDTH and 0 <= q.y < HEIGHT and everything.boundary.distance(q) < 0.6:
                    out.append([round(q.x, 2), round(q.y, 2), round(u, 3), round(v, 3)])
    return out


def manholes(roads, zebras, rails):
    """Round covers in the streets, as [x, y].

    They are too small for the aerial images (40 cm a pixel), so they lie where a sewer
    usually has them: at junctions, at the ends and about every 45 metres in between.
    """
    out = []
    everything = unary_union([g.buffer(ROADS[p["class"]][1] / 2) for g, p in roads if surface_of(p) == "asphalt"])
    tracks = unary_union([g for g, p in rails])
    streets = [(line, p) for g, p in roads if ROADS[p["class"]][2] for line in getattr(g, "geoms", [g])]
    # The long streets first, so that their covers are spread evenly.
    for line, p in sorted(streets, key=lambda s: (-s[0].length, s[0].coords[0])):
        parts = max(1, round(line.length / 45))
        aside = 1.7 if p["class"] in ("tertiary", "secondary") else 0  # beside the line in the middle
        for n in range(parts + 1):
            at = min(line.length - 0.5, line.length * n / parts)
            if at < 0:
                continue
            a, b = line.interpolate(at), line.interpolate(at + 0.5)
            q = Point(a.x - (b.y - a.y) * 2 * aside, a.y + (b.x - a.x) * 2 * aside)
            if 0 <= q.x < WIDTH and 0 <= q.y < HEIGHT and everything.boundary.distance(q) > 1.5 and tracks.distance(q) > 8 \
                    and all(math.dist(z[:2], (q.x, q.y)) > 3 for z in zebras) and all(math.dist(o, (q.x, q.y)) > 22 for o in out):
                out.append([round(q.x, 2), round(q.y, 2)])
    return out


def signs(roads, zebras, lights, beside, clear):
    """Street furniture as it stands in Germany: [kind, x, y] and the names on a street sign.

    The names and the zebra crossings are real; which traffic sign stands at a junction
    follows from the kind of the streets and is not known from the data.
    """
    out = []

    def put(kind, spot, room, *more):
        if spot and clear(*spot) and all(math.dist(spot, t[1:3]) > (room if t[0] == kind else 5 if "street_sign" in (t[0], kind) else 3) for t in out):
            out.append([kind, round(spot[0], 2), round(spot[1], 2), *more])
            return True
        return False

    lines = [(line, p) for g, p in roads for line in getattr(g, "geoms", [g])]
    named = [(line, p) for line, p in lines if p.get("name")]
    widths = {id(line): ROADS[p["class"]][1] for line, p in lines}
    for line, p in named:
        for end in (0, line.length):
            q = line.interpolate(end)
            if not (12 < q.x < WIDTH - 12 and 12 < q.y < HEIGHT - 12):
                continue
            other = [(l, o) for l, o in named if o["name"] != p["name"] and l.distance(q) < 1.5]
            if not other:
                continue
            cross, o = max(other, key=lambda c: widths[id(c[0])])
            at = min(line.length, widths[id(cross)] / 2 + 3)
            n, m = line.interpolate(abs(end - at)), line.interpolate(abs(end - at - 0.5))
            d = n.distance(m)
            if d < 0.1:
                continue
            u, v = (m.x - n.x) / d, (m.y - n.y) / d  # away from the junction
            width = widths[id(line)]
            names = sorted({p["name"], o["name"]})
            if not any(t[0] == "street_sign" and t[3] == names and math.dist(t[1:3], (q.x, q.y)) < 45 for t in out):
                put("street_sign", beside(n.x, n.y, u, v, width), 14, names) or put("street_sign", beside(n.x, n.y, -u, -v, width), 14, names)
            if o["class"] in ("tertiary", "primary") and p["class"] in ("residential", "living_street", "unclassified", "service") and \
                    all(math.dist(l[:2], (q.x, q.y)) > 60 for l in lights):  # Where there are lights, they rule.
                put("give_way", beside(n.x, n.y, -u, -v, width, -2), 20)
                if p["class"] in ("living_street", "residential"):
                    put("living_street" if p["class"] == "living_street" else "zone30", beside(n.x, n.y, u, v, width, 5), 40)
                k = cross.project(q) - 24
                if k > 1:
                    a, b = cross.interpolate(k), cross.interpolate(k + 0.5)
                    e = a.distance(b) or 1
                    put("priority", beside(a.x, a.y, (b.x - a.x) / e, (b.y - a.y) / e, widths[id(cross)]), 110)
    for x, y, u, v, width in zebras:
        if TOWN and ring.signalled(x, y, lights):
            continue
        for way in (1, -1):
            put("crossing", beside(x, y, u * way, v * way, width, -2.6), 5)
    for g, p in load("infrastructure"):
        if p["class"] == "parking" and g.area > 250:
            c = g.centroid
            line, _ = min(lines, key=lambda l: l[0].distance(c))
            a = line.interpolate(line.project(c))
            put("parking_sign", beside(a.x, a.y, 1, 0, 5), 30)
    for line, p in lines:
        kind = p["class"]
        for n, at in enumerate(np.arange(9, line.length - 3, 12.5)):
            a, b = line.interpolate(at), line.interpolate(at + 0.5)
            if not (3 < a.x < WIDTH - 3 and 3 < a.y < HEIGHT - 3):
                continue
            u, v, width = (b.x - a.x) * 2, (b.y - a.y) * 2, widths[id(line)]
            if ROADS[kind][2]:
                what = {2: "cabinet", 5: "hydrant_sign", 9: "letterbox"}.get(int(seeded("street", p["osm"], n).random() * 26))
                if what:
                    way = 1 if n % 2 else -1
                    put(what, beside(a.x, a.y, u * way, v * way, width + 2.6), {"cabinet": 70, "hydrant_sign": 90, "letterbox": 260}[what])
            if kind in ("primary", "tertiary", "unclassified") and n % 2:
                for way in (1, -1):
                    spot = beside(a.x, a.y, u * way, v * way, width)
                    if spot and clear(*spot, True):
                        put("delineator", spot, 12)
    return out


def write_heights():
    """height.png: one pixel for four metres, red are metres above LOW and green 1/256 of them."""
    raw = np.hstack([np.array(Image.open(HERE / name / "height.png"))[:, :cut]
                     for name, cut in ((town.SOURCE, town.GROWN // 16), (west.SOURCE, west.GROWN // 16), (SOURCE, None))]).astype(np.float32) / 256
    w, h = (town.BEFORE + WIDTH) // 4 + 1, HEIGHT // 4 + 1
    fine = np.array(Image.fromarray(raw).resize((w, h), Image.BICUBIC, box=(0.375, 0.375, 0.375 + w / 4, 0.375 + h / 4)))
    # Soft passes hide the steps of the coarse data.
    for _ in range(12):
        p = np.pad(fine, 1, mode="edge")
        fine = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + 4 * fine) / 8
    # The coarse data does not know the dam: its flanks rise from the edge to the crown.
    x0, y0, x1, y1 = (int(v // 4) for v in dam().bounds)
    for j in range(y0, y1 + 2):
        for i in range(x0, x1 + 2):
            at = Point(i * 4, j * 4)
            if dam().contains(at):
                fine[j, i + town.BEFORE // 4] += min(7, dam().exterior.distance(at) * 0.42)
    # A lake is level, and so is the ground of a building site; around them the slope is made up for.
    v, u = np.mgrid[0:h, 0:w] * 4.0
    spots = shapely.points(u.ravel() - town.BEFORE, v.ravel())
    for area, room in ((shapely.Polygon(east()["lake"]).buffer(12), 130),):
        far = shapely.distance(area, spots).reshape(h, w)
        level = float(np.median(fine[(far > 0) & (far < 6)]))
        part = np.clip(far / room, 0, 1)
        fine = level + (fine - level) * part * part * (3 - 2 * part)
    whole = np.round(fine * 256).astype(int)
    Image.fromarray(np.dstack([whole >> 8, whole & 255, whole * 0]).astype(np.uint8)).save(OUT / "height.png", optimize=True)


def points(line):
    return [[round(x, 1), round(y, 1)] for x, y in line.simplify(0.2).coords]


def tree_place(ground, taken, things, barriers, buildings, start):
    """The nearest place to the start with room for a big Christmas tree. Bushes and small trees make way."""
    plants = ("tree", "blossom", "bush", "hydrangea", "flowerbed", "reeds", "iris", "butterbur", "fern")
    free = np.isin(ground, [G["grass"], G["meadow"], G["lawn"]]) & ~taken
    for _, line in barriers:
        paint(free, LineString(line).buffer(1), False)
    for b in buildings:  # The tree is twelve metres high and would hide what is right behind it.
        free[max(0, int(b["y"])):int(b["y"] + b["h"]) + 10, max(0, int(b["x"]) - 5):int(b["x"] + b["w"]) + 6] = False
    for t in things:
        if t[0] not in plants:
            free[max(0, int(t[2]) - 3):int(t[2]) + 11, max(0, int(t[1]) - 6):int(t[1]) + 7] = False
    ys, xs = np.nonzero(free)
    for i in np.argsort(np.hypot(xs - start[0], ys - start[1])):
        x, y = int(xs[i]), int(ys[i])
        if free[max(0, y - 2):y + 3, max(0, x - 2):x + 3].all():
            things[:] = [t for t in things if t[0] not in plants or abs(t[1] - x) > 6 or not -4 < t[2] - y < 9]
            return [x, y]


def reached(start, shut):
    """The squares that one can walk to from a square."""
    seen, todo = np.zeros_like(shut), [(start[1], start[0])]
    seen[start[1], start[0]] = True
    while todo:
        y, x = todo.pop()
        for a, b in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= a < HEIGHT and 0 <= b < WIDTH and not shut[a, b] and not seen[a, b]:
                seen[a, b] = True
                todo.append((a, b))
    return seen


def on_foot(start, taken, barriers):
    shut = taken.copy()
    for _, line in barriers:
        paint(shut, LineString(line).buffer(0.6), True)
    return reached(start, shut)


def heights():
    """Metres above the sea for every square metre."""
    coarse = Image.fromarray(np.asarray(Image.open(HERE / "source" / "height.png")).astype(np.float32) / 256 + LOW)
    return np.asarray(coarse.resize((coarse.width * 16, coarse.height * 16), Image.BICUBIC))[8:8 + HEIGHT, 8:8 + WIDTH]


def lookouts(ground, taken, things, walked):
    """A board with name and height, and a bench, on each hill, at the highest place beside a way."""
    metres = heights()
    ways = np.isin(ground, list(ROAD | {G["path"]}))
    free = np.isin(ground, list(GREEN | {G[c] for c in CROPS[1:]} | {G["soil"]})) & walked & ~taken
    beside = np.zeros_like(free)  # A few steps from a way
    for d in ((0, 7), (0, -7), (7, 0), (-9, 0)):
        beside |= np.roll(ways, d, (0, 1))
    for name, x, y in HILLS:
        near = np.zeros_like(free)
        near[max(50, y - 160):min(HEIGHT - 50, y + 160), max(50, x - 160):min(OLD_EAST - 50, x + 160)] = True
        spots = free & near & beside
        for dy in range(-3, 7, 3):
            for dx in range(-6, 7, 3):
                spots &= np.roll(free, (dy, dx), (0, 1))
        if not spots.any():
            continue
        y, x = np.unravel_index(np.where(spots, metres, 0).argmax(), metres.shape)
        things[:] = [t for t in things if abs(t[1] - x) > 9 or not -6 < t[2] - y < 13]
        things += [["summit", int(x), int(y), [name, f"{metres[y, x]:.0f} m ü. NHN"]], ["bench", int(x) - 1, int(y) + 5]]
    things.sort(key=lambda t: (t[2], t[1]))


def open_shop(buildings, things):
    """Turn the house of the village shop into one, and return its slabs: a forecourt and a path.

    The street is behind it, but its door faces the player. All of this happens after planting,
    so that nothing else in the village moves.
    """
    x, y = SHOP
    shop = next(b for b in buildings if b["form"] == "haus" and b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])
    shop.pop("back", None)
    shop["shop"] = 1
    left, right, foot = shop["x"], shop["x"] + shop["w"], shop["y"] + shop["h"]
    slabs = [(shapely.box(left - 0.5, foot - 0.5, right + 0.5, foot + 4), 0), (LineString(SHOP_PATH), 0.9)]
    area = unary_union([g.buffer(room + 0.8) for g, room in slabs])
    things[:] = [t for t in things if not area.contains(Point(t[1], t[2]))]
    things += [["crates", left + 1.1, foot + 1], ["shop_board", left + 7.8, foot + 1]]
    things.sort(key=lambda t: (t[2], t[1]))
    return slabs


def open_bakery(buildings, things):
    """Turn the house of the bakery in Uelzen into a shop, and return the paved yard before its door.

    The street is behind it, and a lower building hides the right part of its front.
    """
    x, y = BAKERY[0] + west.GROWN, BAKERY[1]
    house = next(b for b in buildings if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])
    house |= {"shop": 2, "door": [5.5]}
    left, foot = house["x"], house["y"] + house["h"]
    yard = shapely.box(left - 0.5, foot - 0.5, left + 11.5, foot + 5)
    area = yard.buffer(1.5)
    things[:] = [t for t in things if not area.contains(Point(t[1], t[2]))]
    things += [["crates", left + 1, foot + 2], ["shop_board", left + 9.8, foot + 1.6]]
    return [(yard, 0)]


def open_taverna(ground, buildings, things):
    """Turn a house in the middle of Uelzen into the Greek restaurant, and return its terrace.

    The terrace ends a metre before the pavement, which slants towards the house, and so do its tables.
    """
    x, y = TAVERNA[0] + west.GROWN, TAVERNA[1]
    house = next(b for b in buildings if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])
    house |= {"form": "haus", "wall": "weiss", "roof": "anthrazit", "floors": 1, "pub": 2, "door": [house["w"] / 2]}
    left, foot, wide = house["x"], house["y"] + house["h"], house["w"]
    street = ~np.isin(ground, [G[n] for n in ("grass", "lawn", "meadow", "forest", "yard")])
    deep = []
    for u in range(left, left + wide):
        v = foot
        while v < foot + 9 and not street[v:v + 2, u - 1:u + 2].any():
            v += 1
        deep.append(v)
    terrace = shapely.Polygon([(left, foot - 0.5), *((left + n + 0.5, v) for n, v in enumerate(deep)), (left + wide, foot - 0.5)]).simplify(0.6).buffer(0)
    things[:] = [t for t in things if t[0] == "street_lamp" or not terrace.buffer(1.6).contains(Point(t[1], t[2]))]
    way = shapely.box(left + wide / 2 - 1.6, foot, left + wide / 2 + 1.6, foot + 9)
    for row, v in enumerate((foot + 2.6, foot + 5.4)):
        for n, u in enumerate((2.6, 7, wide - 7, wide - 2.6)):
            # With its chairs, and room to pass
            place = shapely.box(left + u - 2.1, v - 1.4, left + u + 2.1, v + 0.3)
            if terrace.contains(place) and not place.intersects(way):
                things.append([("taverna_table", "taverna_parasol")[(n + row) % 2], left + u, round(v, 2)])
    things += [["taverna_olive", left + wide / 2 - 2.8, foot + 0.9], ["taverna_olive", left + wide / 2 + 2.8, foot + 0.9]]
    things.sort(key=lambda t: (t[2], t[1]))
    return [(terrace, 0)]


def open_brewery(buildings, things):
    """Turn a barn into the brewery, with hop poles and barrels in front of it."""
    x, y = BREWERY
    barn = next(b for b in buildings if b["form"] == "scheune" and b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])
    barn["brewery"] = 1
    barn["door"] = [barn["w"] / 2]
    left, foot = barn["x"], barn["y"] + barn["h"]
    # The way to the gate, and the grass on which the hops grow.
    area = unary_union([shapely.box(left, foot - 0.5, left + barn["w"], foot + 6), shapely.box(left - 5, foot + 6, left + 4, foot + 11)])
    things[:] = [t for t in things if not area.contains(Point(t[1], t[2]))]
    things += [["hop_pole", left - 3 + i * 2.6, foot + 9.6] for i in range(3)]
    things += [["barrels", left + 10.8, foot + 0.9]]
    things[:] = [[t[0], round(t[1], 2), round(t[2], 2), *t[3:]] if t[0] == "hop_pole" else t for t in things]
    things.sort(key=lambda t: (t[2], t[1]))


def open_pizzeria(buildings, things):
    """Turn a house into the pizzeria, with tables in its garden."""
    x, y = PIZZERIA
    house = next(b for b in buildings if b["form"] == "haus" and b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])
    house["pizzeria"] = 1
    left, foot = house["x"], house["y"] + house["h"]
    tables = [(left + 1, foot + 5.5), (left + 7.6, foot + 3.8)]
    # Room for the tables and for the scooter.
    area = unary_union([shapely.box(a - 2, b - 2, a + 2, b + 1.5) for a, b in tables] + [shapely.box(left + 6, foot + 5, left + 11, foot + 10)])
    things[:] = [t for t in things if not area.contains(Point(t[1], t[2]))]
    things += [["pizza_table", a, b] for a, b in tables]
    things.sort(key=lambda t: (t[2], t[1]))


def open_pub(buildings, things):
    """Turn a barn into the pub, with tables in front of it."""
    x, y = PUB
    barn = next(b for b in buildings if b["form"] == "scheune" and b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"])
    barn["pub"] = 1
    barn["door"] = [8.5]
    left, foot = barn["x"], barn["y"] + barn["h"]
    area = shapely.box(left, foot - 0.5, left + barn["w"] - 1.5, foot + 2.2)
    things[:] = [t for t in things if t[0] == "street_lamp" or not area.contains(Point(t[1], t[2]))]
    things += [["barrel_table", left + 5, foot + 1], ["beer_table", left + 13, foot + 1.5], ["beer_table", left + 21.5, foot + 1.5]]
    things.sort(key=lambda t: (t[2], t[1]))


def stork_nest(ground, taken, things, barriers, start):
    """A pole with a nest on the open meadow by a stream that is nearest to the start."""
    free = (ground == G["meadow"]) & ~taken
    for _, line in barriers:
        paint(free, LineString(line).buffer(4), False)
    for t in things:
        free[max(0, int(t[2]) - 5):int(t[2]) + 8, max(0, int(t[1]) - 6):int(t[1]) + 7] = False
    wet = raster(unary_union([line for line, _ in streams()]).buffer(45))
    ys, xs = np.nonzero(free & wet)
    for i in np.argsort(np.hypot(xs - start[0], ys - start[1]), kind="stable"):
        x, y = int(xs[i]), int(ys[i])
        if free[y - 5:y + 6, x - 5:x + 6].all():
            things.append(["stork_nest", x, y])
            things.sort(key=lambda t: (t[2], t[1]))
            return


STATIONS = ("station", "station_north") if HOME else ("station_uelzen",) if UELZEN else ("station_unna",)


@lru_cache
def station(name="station"):
    """A station that was drawn by hand: the one at the level crossing, the one in the north, the one in Uelzen or the one in Unna."""
    plan = json.loads((HERE / "source" / f"{name}.json").read_text())
    return plan if HOME else moved(plan, BEFORE)


def moved(plan, by):
    """The plan of a station, which is drawn in metres on the whole map, for a part with another origin."""
    for p in plan["platforms"]:
        p["from"], p["to"] = p["from"] + by, p["to"] + by
        if "roof_from" in p:
            p["roof_from"] += by
    for name in ("building", "place"):  # In Unna the map has both already.
        if name in plan:
            plan[name]["x"] += by
    for name in ("square", "road", "without"):
        if name not in plan:
            continue
        plan[name][0::2] = [x + by for x in plan[name][0::2]]
    for gate in plan["gates"]:
        gate[0], gate[4] = gate[0] + by, gate[4] + by
    for name in ("ways", "forecourt", "fences", "station_fences"):
        plan[name] = [[[x + by, y] for x, y in way] for way in plan.get(name, [])]
    for t in plan["things"]:
        t[1] += by
    return plan


def platforms(plan, tracks):
    """Each platform as the two ends of the middle of its track, its side of it and its depth; an island has a 1 after that."""
    out = []
    for p in plan["platforms"]:
        line = LineString(tracks[p["track"]])
        ends = [line.intersection(LineString([(x, 0), (x, HEIGHT)])) for x in (p["from"], p["to"])]
        out.append([*[round(v, 2) for q in ends for v in (q.x, q.y)], p.get("side", 1 if p["track"] == 1 else -1), p["depth"], *([1] if p.get("island") else [])])
    return out


LOW_PLANTS = ("bush", "box", "thuja", "hydrangea", "flowerbed", "fern", "blossom")
ROOF = 9.5  # So many metres are between two posts of a roof over a platform, as in frontend/src/map/station.ts.


def roofs(plan, built):
    """The glass roofs over the platforms that have one, a piece for each post, with the slope of the track."""
    out = []
    for p, (x0, y0, x1, y1, side, *_) in zip(plan["platforms"], built):
        if "roof" in p:
            slope = (y1 - y0) / (x1 - x0)
            # Where steps come up, the first post stands beyond them.
            first = p.get("roof_from", x0 + ROOF / 2)
            for k in range(int((x1 - first) / ROOF + 0.5)):
                x = first + ROOF * k
                out.append(["platform_roof", round(x, 2), round(y0 + slope * (x - x0) + side * p["roof"], 2), round(slope, 3)])
    return out


def gravel(land):
    """Around the station of Unna there is gravel between the tracks, not grass. `land` is that of the whole map."""
    for ring in json.loads((HERE / "source" / "station_unna.json").read_text())["gravel"]:
        img = Image.new("1", land.shape[::-1])
        ImageDraw.Draw(img).polygon([((x + town.BEFORE) * 2, y * 2) for x, y in ring], fill=1)
        land[np.array(img)] = LAND.index("gravel")


def underpass():
    """The tunnel to the platforms of Unna, in metres on the whole map."""
    return json.loads((HERE / "source" / "station_unna.json").read_text())["underpass"]


def subway():
    """The tunnel for pedestrians below the tracks north of the shopping centre of Unna."""
    return json.loads((HERE / "source" / "station_unna.json").read_text())["subway"]


def open_station(plan, tracks, edges, slabs, buildings, barriers, places, things):
    """Put a station on the finished map, so that nothing else in the village moves."""
    built = platforms(plan, tracks)
    if "without" in plan:
        x0, y0, x1, y1 = plan["without"]
        buildings[:] = [b for b in buildings if not (x0 < b["x"] and b["x"] + b["w"] < x1 and y0 < b["y"] and b["y"] + b["h"] < y1)]
        sidings = unary_union([LineString(t) for t in tracks])
        things[:] = [t for t in things if not (x0 < t[1] < x1 and y0 < t[2] < y1 and sidings.distance(Point(t[1], t[2])) < 3)]
    # What the renderer paints as a platform begins a little beside the track.
    decks = []
    for x0, y0, x1, y1, side, depth, *_ in built:
        near = 2.6 if side < 0 else 1.4
        decks.append(shapely.Polygon([(x0, y0 + side * near), (x1, y1 + side * near), (x1, y1 + side * (near + depth)), (x0, y0 + side * (near + depth))]))
    x0, y0, x1, y1 = built[0][:4]
    # The square ends where the bed of the railway begins, also between the platform and the street.
    fall = (y1 - y0) / (x1 - x0)
    south = built[0][4] > 0  # There the square lies south of the tracks, otherwise north of them.
    rim, beside = (HEIGHT, 3) if south else (0, -3)
    bed = shapely.Polygon([(x0 - 40, rim), (x1 + 40, rim), (x1 + 40, y1 + 40 * fall + beside), (x0 - 40, y0 - 40 * fall + beside)])
    square = shapely.box(*plan["square"]).intersection(bed)
    road = shapely.box(*plan["road"])
    paved = [(square, 0)] + [(LineString(w), 1.5) for w in plan.get("ways", [])] + [(shapely.box(*b), 0) for b in plan["bus_bays"]] + [(d, 0) for d in decks]
    forecourt = [shapely.Polygon(ring) for ring in plan.get("forecourt", [])]
    slabs[:] = np.minimum(slabs, edge_field(paved + [(p, 0) for p in forecourt]))
    edges[..., 1] = np.minimum(edges[..., 1], edge_field([(road, 0)]))

    # The wall against the noise makes room for the southern platform.
    wall, track, moved = plan.get("wall"), LineString(tracks[1]), []
    line = [(x, track.intersection(LineString([(x, 0), (x, HEIGHT)])).y) for x in range(wall["from"], wall["to"])] if wall else []
    for kind, run in barriers if wall else ():
        if kind == "noise":
            for q in run:
                if wall["from"] < q[0] < wall["to"]:
                    y = float(np.interp(q[0], *zip(*line)))
                    if 0 < q[1] - y < wall["beside"]:
                        q[1] = round(max(q[1], y + min(wall["beside"], 4.2 + (q[0] - wall["from"]) / 2)), 1)
                        moved.append(tuple(q))
    b = plan.get("building")
    house = [box_of(b["x"], b["y"], b["w"], b["h"]).buffer(1)] if b else []
    area = unary_union([g.buffer(room + 0.8) for g, room in paved] + [road.buffer(1), *house, *([LineString(moved).buffer(1)] if moved else [])]
                       # Trees in front would hide the station.
                       + [shapely.box(plan["square"][0], b["y"] - 9 if b else plan["square"][1], plan["square"][2], plan["square"][3]).intersection(bed)]
                       + [Point(t[1], t[2]).buffer(1.5) for t in plan["things"]])
    things[:] = [t for t in things if not area.contains(Point(t[1], t[2]))]
    # Trees may stand on a paved forecourt, flower beds may not.
    things[:] = [t for t in things if t[0] not in LOW_PLANTS or not any(p.contains(Point(t[1], t[2])) for p in forecourt)]
    things += plan["things"] + roofs(plan, built)
    barriers += [["pipe_rail", line] for line in plan.get("fences", [])]
    barriers += [["station_fence", line] for line in plan.get("station_fences", [])]
    things.sort(key=lambda t: (t[2], t[1]))
    if b:
        buildings.append(dict(b))
        places.append(plan["place"])
    return built


def solar_field():
    """The panels beside the motorway, in the rows of the data."""
    out = []
    for g, p in load("infrastructure"):
        if p["class"] == "generator":
            x0, _, x1, _ = g.bounds
            for x in np.arange(x0 + 3, x1 - 2, 6):
                cut_ = g.intersection(LineString([(x, 0), (x, HEIGHT)]))
                if not cut_.is_empty:
                    out.append(["solar_panel", round(float(x), 1), round(cut_.bounds[3], 1)])
    return out


def pillars():
    """The front row of pillars of the viaducts, a little in front of the deck."""
    out = []
    wet = unary_union([line.buffer(half + 2) for line, half in streams()])
    ways = unary_union([g.buffer(4) for g, p in load("segment") if p["subtype"] == "road" and p["class"] != "motorway"])
    for _, south in viaducts():
        for at in np.arange(14, south.length - 8, 28):
            q = south.interpolate(at)
            foot = Point(q.x, q.y + ROADS["motorway"][1] / 2 + 6)
            if 3 < q.x < WIDTH - 3 and not wet.contains(foot) and not ways.contains(foot):
                out.append(["pillar", round(foot.x, 1), round(foot.y, 1)])
    return out


def lay_estate(ground, taken, edges, slabs, pavement, roads, buildings, places, things, barriers):
    """Puts the halls and yards of the industrial estate in place; returns the lines of its bays."""
    estate.rebuild(buildings, places, taken)
    here = estate.frame()
    slabs[here] = pavement[here]  # Halls have no slab path to their middle.
    edges[..., 1] = np.minimum(edges[..., 1], edge_field([(estate.paved("asphalt"), 0)]))
    yard = raster(estate.paved("asphalt", "paving", "concrete"))
    ground[yard & ~np.isin(ground, list(ROAD | {G["sidewalk"], G["path"], G["water"]}))] = G["concrete"]
    lanes = unary_union([g.buffer(ROADS[p["class"]][1] / 2) for g, p in roads if p["class"] in ROADS])
    return estate.furnish(buildings, things, barriers, lanes, ground == G["sidewalk"], ground == G["water"])


def furnish_home(ground, taken, buildings, barriers, places, things, car):
    """What there is only in Mühlhausen and around it: returns the start, the Christmas tree, slabs and the animals."""
    # On foot the game starts on the pavement beside the place where a car would start.
    free = (ground == G["sidewalk"]) & ~taken
    # There the first car is parked, see frontend/src/vehicles/parked.ts.
    free[car[1] - 1:car[1] + 4, car[0] + 2:car[0] + 5] = False
    start = min(((int(x), int(y)) for y, x in zip(*np.nonzero(free[car[1] - 30:car[1] + 30, car[0] - 30:car[0] + 30]))
                 for x, y in [(x + car[0] - 30, y + car[1] - 30)] if all(math.dist((x, y), t[1:3]) > 5 for t in things)),
                key=lambda c: math.dist(c, car))

    slabs = open_shop(buildings, things)
    open_brewery(buildings, things)
    open_pizzeria(buildings, things)
    open_pub(buildings, things)
    lookouts(ground, taken, things, on_foot(start, taken, barriers))
    tree = tree_place(ground, taken, things, barriers, buildings, start)
    stork_nest(ground, taken, things, barriers, start)
    animals = rebuild_farm(buildings, things, taken)
    animals += furnish_valley(buildings, things)
    furnish_east(barriers, places, things)
    buildings.sort(key=lambda b: b["x"] >= OLD_EAST)
    return start, tree, slabs, animals


def branch(tracks):
    """Which tracks belong to the line from Unna to Hamm, which passes Uelzen: the two that run from south-west to north-east."""
    return [i for i, t in enumerate(tracks) if abs(t[0][0] - t[-1][0]) > 600 and min(t[0][1], t[-1][1]) < 0]


def build_part():
    """One part of the map, complete with everything that stands on it."""
    ground, village, streets, roads, rails = build_ground()
    placed, taken, dropped = place_buildings(ground, streets, roads)
    buildings, places = describe_buildings(placed, ground)
    free_doors(taken, buildings)
    walks, drives, driven = door_paths(ground, taken, buildings)
    paths = [(line, 1.4) for line in walks] + [(line, 2.4) for line in drives]
    gardens, borders = back_gardens(ground, taken, buildings, paths)
    terraces = [(shapely.box(max(a["x0"] + 0.6, a["doors"][0] - 5), a["y0"] - 0.5, min(a["x1"] - 0.6, a["doors"][-1] + 5), a["y0"] + 3.6), 0) for a in gardens]
    terraces += [(shapely.box(b["x"] + d - 1.6, b["y"] + b["h"] - 0.5, b["x"] + d + 1.6, b["y"] + b["h"] + 2.4), 0)
                 for b in buildings if b.get("back") and b["form"] == "haus" for d in doors_of(b)]
    barriers = untangle(off_road(walls(ground, taken, paths) + garden_fences(ground, taken, roads, buildings, paths + [(t, 0.6) for t, _ in terraces]) + borders, ground))
    rails_of_bridges = bridge_rails(roads, ground)
    crossed = shapely.STRtree([LineString(line) for _, line in rails_of_bridges])
    barriers = [b for b in barriers if not len(crossed.query(LineString(b[1]), "crosses"))] + rails_of_bridges + pipe_walls()
    tunnel = ring.covered(load("segment")) if TOWN else None
    if TOWN:
        barriers = ring.fence(barriers, [g for g, p in roads if p.get("name") == ring.plan()["tunnel"]["name"]], tunnel, ROADS["secondary"][1] / 2)
    bridges = rail_bridges(roads, rails)
    zebras, lights = road_marks(roads, [] if TOWN else bridges)

    parking = [(g, 0) for g, p in load("infrastructure") if p["class"] == "parking"]
    water = [(g, 0 if polygons(g) else p["half"]) for g, p in load_water()]
    parking += [(shapely.Polygon(east()["turning"]), 0), (box_of(*east()["slipway"], 0.1), 0)]
    # The ways of the public join the slabs in `paved_paths`.
    if TOWN:  # In the old town one parks on the paving.
        parking = [(g, half) for g, half in parking if not oldtown.wall().contains(g.centroid)]
    kinds = {"asphalt": parking, "slabs": [(line, 0.8) for line in walks] + [(line, 1.6) for line in drives] + terraces,
             # The renderer draws the jetties itself, up to their very edge.
             "dirt": [(box_of(*jetty, 0.35), 0) for jetty in east()["jetties"]]}
    for g, p in roads:
        if surface_of(p) not in ("slabs", "plaza"):
            kinds[surface_of(p)].append((g, ROADS[p["class"]][1] / 2))
    edges = np.dstack([edge_field(water), edge_field(kinds["asphalt"]), edge_field(kinds["dirt"])])
    beside = [(g, ROADS[p["class"]][1] / 2 + WALK) for g, p in roads if ROADS[p["class"]][2]]
    pavement = edge_field(beside)
    pavement[~streets] = 255
    for x, y, r in islands():
        paint(pavement, Point(x, y).buffer(r + 1), 255)
    slabs = np.minimum(pavement, paved_paths(kinds["slabs"], roads, edges[:, :, 2]))
    things = plant(ground, taken, roads, rails, paths, driven, buildings, barriers, lights, zebras, village, np.dstack([edges, slabs]), gardens)
    if TOWN:
        shut = ring.lids(tunnel, ROADS["secondary"][1] / 2)
        # Boards have no place among the traffic lights, where one looks for signs.
        things = [t for t in things if not shut.contains(Point(t[1], t[2])) and not (t[0] == "information" and ring.signalled(t[1], t[2], lights))]
        things += ring.signs(roads, lights, lambda p: ROADS[p["class"]][1]) + ring.tunnel_signs(tunnel, ROADS["secondary"][1] / 2)
        things += ring.bollards(tunnel, ROADS["secondary"][1] / 2, buildings)
    roads += lay_ways(ground, edges, barriers, things, roads, kinds["dirt"])
    if TOWN:  # The ways of the parks come after the planting too, so that nothing else moves.
        roads = parks.without_old_ways(roads)
        edges[..., 2] = edge_field([(g, ROADS[p["class"]][1] / 2) for g, p in roads if surface_of(p) == "dirt"] + parks.gravel())
        slabs = np.minimum(pavement, paved_paths(kinds["slabs"] + parks.paving(), roads, edges[:, :, 2]))
    seen, fits, car = reachable(ground, taken, roads)
    start = tree = None
    animals, bays = [], []
    if HOME:
        start, tree, more, animals = furnish_home(ground, taken, buildings, barriers, places, things, car)
        slabs = np.minimum(slabs, edge_field(more + aprons()))
        bays = lay_estate(ground, taken, edges, slabs, pavement, roads, buildings, places, things, barriers)

    frame = shapely.box(-20, -20, WIDTH + 20, HEIGHT + 20)
    names, main, through, field_ways = {}, [], [], []
    for g, p in roads:
        for line in getattr(g, "geoms", [g]):
            if p.get("name"):
                names.setdefault(p["name"], []).append(points(line))
            elif p["class"] in ("track", "lane"):
                field_ways.append(points(line))
            if p["class"] in ("primary", "secondary", "motorway"):
                main.append(points(line))
            if p["class"] == "tertiary":
                through.append(points(line))
    three = []
    if TOWN:
        main, three = ([points(line) for line in lines] for lines in ring.lanes(roads))
        zebras = [[*z, *([1] if ring.signalled(*z[:2], lights) else [])] for z in zebras]
    tracks = [points(line) for g, _ in rails for line in getattr(g.intersection(frame), "geoms", [g.intersection(frame)])]
    tracks = sorted(tracks, key=lambda t: abs(t[0][0] - t[-1][0]) < WIDTH)  # through tracks first
    if TOWN:
        tracks = railway.through(tracks, town.GROWN, oldtown.plan()["tracks"])
        tracks = [t for t in tracks if not railway.passes(t, oldtown.moved(oldtown.plan()["tracks_left_out"]))]
    if HOME:
        single, *double = new = lay(*tracks[:2])
        tracks[2:2] = new
    elif UELZEN:
        line = sorted(branch(tracks), key=lambda i: min(tracks[i], key=lambda q: q[1])[0])
        *double, one, other = lay_west(*tracks[:2], *(tracks[i] for i in line), west.GROWN)
        for i, track in zip(line, double):
            tracks[i] = track
        new = [*double, one, other]
        tracks += one, other
    else:
        new = []
    for line in new:
        clear(line, things, barriers)
    decks = [d for name in STATIONS for d in open_station(station(name), tracks, edges, slabs, buildings, barriers, places, things)]
    gullies, covers = drains(roads), manholes(roads, zebras, rails)
    gates = [g for name in STATIONS for g in station(name)["gates"]]
    for line in new:
        clear(line, [], [], gullies, covers)
    asphalt = [(g, ROADS[p["class"]][1]) for g, p in roads if surface_of(p) == "asphalt"]
    if HOME:
        gates += gates_of(single, asphalt)
    if not TOWN:
        gates += gates_of(between(*double), asphalt, 2.1)
    rails += [(LineString(line), {"subtype": "rail"}) for line in new]
    uncover([p for x, y, way, long, *middle in gates for p in ((x, y), (x, y + long if way == 2 else y), middle)] + middles_of_walls(rails_of_bridges), things)
    solid = shapely.STRtree([shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]).buffer(1) for b in buildings]
                            + [LineString(line).buffer(0.8) for kind, line in barriers if kind not in MADE_UP] + [LineString(t).buffer(7) for t in tracks]
                            + [shapely.box(min(d[0], d[2]), min(d[1], d[3]), max(d[0], d[2]), max(d[1], d[3])).buffer(9) for d in decks]
                            + [Point(x, y).buffer(4) for g in gates for x, y in (g[:2], g[4:6])]
                            # A tree here would hide the gate or the crossing behind it.
                            + [shapely.box(x - w, y, x + w, y + 9) for g in gates for w, (x, y) in ((4, g[:2]), (7, g[4:6]))])

    fenced = shapely.STRtree([LineString(line).buffer(0.8) for kind, line in barriers if kind in MADE_UP])

    def free(x, y, fences=True):
        """Whether a tree of an avenue may stand here: beside all ways, water, houses, the railway and the fences."""
        if fences and len(fenced.query(Point(x, y), "intersects")):
            return False
        if not (1 <= x < WIDTH - 1 and 1 <= y < HEIGHT - 1) or taken[int(y), int(x)] or ground[int(y - 0.1), int(x)] in ROAD:
            return False
        return (edges[int(y), int(x)] > 128 + 10).all() and slabs[int(y), int(x)] > 128 + 6 and not len(solid.query(Point(x, y), "intersects"))

    def width_of(name):
        return max(ROADS[p["class"]][1] for _, p in roads if p.get("name") == name and p["class"] in ("residential", "tertiary", "secondary", "primary"))

    edged = []
    if HOME:
        edged = line_up(roads, width_of, free, things)
        put_up(roads, width_of, free, things, barriers)
    closures, works, guards = close(edges, slabs, roads, things, barriers, gullies, covers, seam={"home": "W", "west": "EW", "town": "E"}[PART], short=3 if TOWN else 7)
    if HOME:
        closures.append(east()["closure"])
        works = sorted(works + east()["works"], key=lambda t: (t[2], t[1]))
        guards += east()["guards"]
    # Last of all, so that nothing but the signs and lamps moves.
    doors = [(b["x"] + d, b["y"] + b["h"]) for b in buildings for d in doors_of(b)]
    middles = [line for g, p in roads if p["class"] in PAVED for line in getattr(g, "geoms", [g])]
    lost = to_the_roadside(edges, pavement, slabs, middles, np.isin(ground, list(ROAD)), taken, tracks, buildings, barriers, things, works, doors, gates, PARKED if HOME else [])
    lost += off_the_pavement(edges, slabs, taken, buildings, barriers, things, works, doors)
    if TOWN:  # Without one of its many signs the ring is as clear as before.
        things[:] = [t for t in things if t not in lost or t[0] not in ring.KINDS]
    if HOME:
        unlit(things)
    works.sort(key=lambda t: (t[2], t[1]))
    things.sort(key=lambda t: (t[2], t[1]))
    dress(buildings, things, barriers)
    if HOME:
        turn_bench(things)
    if UELZEN:
        slabs = np.minimum(slabs, edge_field(open_bakery(buildings, things)))
        animals = furnish_uelzen(ground, buildings, things, barriers, roads)
        slabs = np.minimum(slabs, edge_field(open_taverna(ground, buildings, things)))
    if TOWN:
        furnish_town(buildings, things)
        parks.build(things, barriers)
    if HOME:
        x0, y0, x1, y1 = firehouse.read()["bare"]
        edges[y0:y1, x0:x1, 1] = edge_field(firehouse.without_drive(kinds["asphalt"]))[y0:y1, x0:x1]
    world = {
        "attribution": "© OpenStreetMap contributors", "licence": "ODbL-1.0", "width": WIDTH, "height": HEIGHT,
        "start": start and {"x": start[0], "y": start[1]}, "tree": tree, "streams": [[half, points(line)] for line, half in streams()], "car": {"x": car[0], "y": car[1]}, "land": LAND, "rails": tracks, "railBridges": bridges, "platforms": decks, "gates": gates,
        "motorway": [[ROADS["motorway"][1] / 2, points(g)] for g in motorway()[0]],
        "viaducts": [[points(a), points(b)] for a, b in viaducts()],
        "mainRoads": main, "throughRoads": unlined(through) if HOME else through, "fieldWays": field_ways, "tarred": tarred(roads, ROADS, WALK), "marks": marks(roads, ROADS, width_of, by_eye=HOME), "edged": edged, "zebras": zebras, "drains": gullies, "manholes": covers, "lowest": LOW, "lights": lights, "pitches": pitches(), "bays": bays, "lakes": [[math.floor(v) if i < 2 else math.ceil(v) for i, v in enumerate(lake().bounds)]] if HOME else [],
        "jetties": east()["jetties"] if HOME else [], "slipways": [east()["slipway"]] if HOME else [], "goals": goals(pitches()), "barriers": barriers, "places": places, "streets": dict(sorted(names.items())), "oneWays": one_ways(roads) if HOME else ring.all_one_ways(roads, tunnel, points) if TOWN else [], "threeLanes": three,
        "tunnels": [{"name": ring.plan()["tunnel"]["name"], "line": points(tunnel), "half": ROADS["secondary"][1] / 2, "lid": ring.plan()["tunnel"]["lid"]}] if TOWN else [], "buildings": buildings, "things": things, "animals": animals,
        "closures": closures, "works": works, "guards": guards,
        "islands": planted_islands() if HOME else [],
    }
    report = {"buildings": len(placed), "without room": dropped, "parts": Counter(b["form"] for b in buildings),
              "things": Counter(t[0] for t in things), "barriers": Counter(b[0] for b in barriers), "zebras": len(zebras), "streets": len(names), "start": start, "signs on a street": lost,
              "rail bridges": world["railBridges"], "reachable by car": round(float(seen.sum() / fits.sum()), 4)}
    land = land_cover(rails, buildings)
    if TOWN:
        parks.cover(land, LAND)
    return {"ground": ground, "taken": taken, "pavement": (pavement_of(roads), streets), "edges": edges, "slabs": slabs, "land": land, "world": world, "gardens": gardens, "seen": seen, "report": report}


def build_beyond(area):
    """A part in the west. It is built by a second copy of this file, which takes its area from area_west.py or area_town.py."""
    sys.modules["area"] = importlib.import_module(area)
    spec = importlib.util.spec_from_file_location(f"build_map_{area}", __file__)
    copy = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(copy)
    return copy.build_part()


def build():
    """The parts, each built on its own and at the same time, and then joined and written."""
    with ProcessPoolExecutor(2, multiprocessing.get_context("spawn")) as pool:
        later = [pool.submit(build_beyond, name) for name in ("area_west", "area_town")]
        home = build_part()
        beyond, downtown = (part.result() for part in later)
    return assemble(home, beyond, downtown)


def assemble(home, beyond, downtown):
    """Joins the parts, adds what is planned by hand, and writes the whole map."""
    whole = join(beyond, home, west.GROWN)
    world = whole["world"]
    # The cables of the power lines, in the metres of the first part.
    world["power"] = json.loads((HERE / west.SOURCE / "village.json").read_text())["power"]
    raise_halls(world["buildings"], world["things"], world["barriers"])
    school.build(world["buildings"], world["things"], world["barriers"], world["pitches"])
    here = whole["slabs"][:, west.GROWN:]
    here[:] = np.minimum(here, edge_field(school.yards()))
    school.cover(whole["land"][:, west.GROWN * 2:], LAND)
    firehouse.build(world["buildings"], world["things"], world["barriers"])
    firehouse.pave(whole["land"][:, west.GROWN * 2:], LAND, here)
    henhouse.build(world["buildings"], world["things"], world["barriers"])
    henhouse.cover(whole["land"][:, west.GROWN * 2:], LAND, here)
    kindergarten.build(world)
    here[:] = np.minimum(here, edge_field(kindergarten.yards()))
    kindergarten.cover(whole["land"][:, west.GROWN * 2:], LAND)
    machine_shed.build(world["buildings"], world["things"])
    machine_shed.pave(whole["land"][:, west.GROWN * 2:], LAND)
    cow_hall.build(world["buildings"], world["things"])
    cow_hall.pave(whole["land"][:, west.GROWN * 2:], LAND)
    rails = world["rails"]
    line = sorted((rails[i] for i in branch(rails)), key=lambda track: min(track, key=lambda q: q[1])[0])
    world["loops"], world["through"] = ways(rails, *rails[2:5], *line)
    # Firms are no places that somebody looks for; the middle of the village is.
    world["places"] = [p for p in world["places"] if p["x"] >= 0 or p["name"].startswith("Bahnhof")] + [{"name": "Ortsmitte Uelzen", "x": -177, "y": 904}]
    playground.build(world["things"], world["barriers"], world["places"])
    playground.cover(whole["land"], LAND, west.GROWN)
    restareas.build(world, whole["land"][:, west.GROWN * 2:], LAND, whole["edges"][:, west.GROWN:], here, edge_field)
    # Last, as it appends a building.
    sports.build(world["buildings"], world["things"], world["barriers"])
    sports.pave(whole["land"][:, west.GROWN * 2:], LAND)
    # The town comes after everything, so that no house gets another number.
    plan = oldtown.plan()
    names = {mark["name"] for mark in plan["landmarks"]} - {name for name, _, _ in plan["places"]}
    downtown["world"]["places"] = [p for p in downtown["world"]["places"] if p["name"] in names] + [{"name": name, "x": x + town.BEFORE, "y": y} for name, x, y in plan["places"]]
    numbered = len(world["buildings"])
    whole = join(downtown, whole, town.BEFORE, -west.GROWN)
    world = whole["world"]
    # It runs through all parts, so it waits for the last one.
    world["shuttle"], switches = shuttle(*world["rails"][:2])
    world["rails"] += switches
    gravel(whole["land"])
    world["underpasses"] = [underpass(), subway()]
    oldtown.pave(whole["land"], LAND, town.BEFORE)
    bus_station.build(world)
    bus_station.pave(whole["land"], LAND, town.BEFORE)
    station = whole["slabs"][:, :town.GROWN]
    station[:] = np.minimum(station, edge_field([(shapely.transform(g, lambda c: c + [town.BEFORE, 0]), half) for g, half in bus_station.slabs()])[:, :town.GROWN])
    world["beds"] = parks.beds()
    oldtown.yard(world["things"], whole["land"], LAND, world["west"])
    mall.build(world)
    mall.pave(whole["edges"], whole["slabs"], world["west"], edge_field)
    market.build(world)
    market.pave(whole["edges"], whole["slabs"], world["west"], edge_field)
    openings.build(world["barriers"])
    centre.build(world, whole, LAND, ROADS, edge_field)
    OUT.mkdir(parents=True, exist_ok=True)
    write_heights()
    Image.fromarray(whole["land"]).save(OUT / "land.png", optimize=True)
    Image.fromarray(whole["edges"]).save(OUT / "edges.png", optimize=True)
    Image.fromarray(whole["slabs"]).save(OUT / "walks.png", optimize=True)
    rows = [f"{json.dumps(k)}:" + ("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in v) + "\n]"
            if isinstance(v, list) and k != "land" else json.dumps(v, ensure_ascii=False, separators=(",", ":"))) for k, v in world.items()]
    (OUT / "world.json").write_text("{\n" + ",\n".join(rows) + "\n}\n")
    return {**home, "west": beyond, "town": downtown, "whole": whole, "numbered": numbered}


if __name__ == "__main__":
    built = build()
    for part in (built, built["west"], built["town"]):
        for key, value in part["report"].items():
            print(f"{key}: {dict(value) if isinstance(value, Counter) else value}")
