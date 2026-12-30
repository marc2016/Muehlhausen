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

import json
import math
import random
from collections import Counter, deque
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely import affinity
from shapely.geometry import LineString, Point, shape
from shapely.ops import unary_union

from area import HEIGHT, WIDTH, to_tiles

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "frontend" / "public" / "map"

GROUND = ["grass", "lawn", "meadow", "forest", "wheat", "maize", "beet", "furrow", "soil", "yard", "pitch", "sand",
          "gravel", "water", "path", "track", "sidewalk", "planks", "paving", "asphalt", "main_road"]
G = {name: i for i, name in enumerate(GROUND)}
LAND = ["grass", "meadow", "forest", "wheat", "maize", "beet", "furrow", "yard", "pitch", "sand", "gravel"]
CROPS = ["", "wheat", "maize", "beet", "furrow"]  # numbers in source/fields.png
GREEN = {G[n] for n in ("grass", "lawn", "meadow", "forest")}
ROAD = {G[n] for n in ("track", "paving", "asphalt", "main_road")}
PAVED = {"pedestrian", "living_street", "unclassified", "residential", "tertiary", "secondary", "primary", "service"}
FOOT = {"steps", "path", "footway", "cycleway", "unknown"}


def surface_of(p):
    """asphalt, slabs or dirt"""
    hard = p.get("surface") in ("paved", "paving_stones")
    if p["class"] in PAVED or p["class"] == "track" and hard:
        return "asphalt"
    return "slabs" if p["class"] in FOOT and hard else "dirt"


# Class of road: ground, width in tiles, pavement beside it inside the village. The streets
# are a little wider than in reality, so that two cars can pass each other.
ROADS = {
    "steps": ("path", 2, False), "path": ("path", 2, False), "footway": ("path", 2, False),
    "cycleway": ("path", 3, False), "pedestrian": ("asphalt", 4, False), "unknown": ("path", 2, False),
    "track": ("track", 4.5, False), "service": ("asphalt", 5, False), "living_street": ("asphalt", 7, False),
    "unclassified": ("asphalt", 7, False), "residential": ("asphalt", 8, True), "tertiary": ("asphalt", 9.5, True),
    "secondary": ("main_road", 10, True), "primary": ("main_road", 11, False),
}
WALK = 1.9  # width of the pavement
LOW = 50  # metres above the sea, the zero of source/height.png
STREAM = {"stream": 1.3, "ditch": 0.8, "drain": 0.8}


def load(kind):
    data = json.loads((HERE / "source" / f"{kind}.geojson").read_text())
    return [(shapely.transform(shape(f["geometry"]), to_tiles), f["properties"]) for f in data["features"]]


def polygons(geometry):
    if geometry.geom_type == "Polygon":
        return [geometry]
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


def seeded(*key):
    return random.Random("/".join(map(str, key)))


def aerial_facts():
    """What was read from the aerial images, see read_aerial.py."""
    return {**json.loads((HERE / "source" / "aerial.json").read_text()), **json.loads((HERE / "source" / "aerial_by_eye.json").read_text())}


def sow(ground, names, step):
    """Put the crops of the aerial images on the farmland; `step` is pixels per metre."""
    crops = np.array(Image.open(HERE / "source" / "fields.png").resize((WIDTH * step, HEIGHT * step), Image.NEAREST))
    farmland = np.isin(ground, [names.index(c) for c in CROPS[1:]])
    for i, crop in enumerate(CROPS[1:], 1):
        ground[farmland & (crops == i)] = names.index(crop)


def paint_land():
    for geometry, p in load("land_use"):
        kind = p["class"]
        if kind == "farmland":
            code = G[seeded(p["osm"].split("@")[0]).choice(("wheat", "wheat", "maize", "beet", "furrow"))]
        else:
            code = {"meadow": G["meadow"], "grass": G["lawn"], "residential": G["lawn"], "farmyard": G["yard"],
                    "pitch": G["pitch"], "playground": G["sand"], "allotments": G["lawn"], "school": G["lawn"],
                    "kindergarten": G["lawn"], "industrial": G["gravel"]}.get(kind)
        if code is not None:
            order = 1 if kind in ("residential", "industrial", "school", "kindergarten") else 0
            yield order, geometry, code
    for geometry, p in load("land"):
        code = {"forest": G["forest"], "wood": G["forest"], "scrub": G["grass"], "grassland": G["meadow"]}.get(p["class"])
        if code is not None and polygons(geometry):
            yield 2, geometry, code


def build_ground():
    ground = np.zeros((HEIGHT, WIDTH), np.uint8)
    # Yards, pitches and playgrounds lie inside residential areas, so those come first.
    layers = sorted(paint_land(), key=lambda l: (-(l[0] == 1), l[0], -l[1].area))
    for _, geometry, code in layers:
        ground[raster(geometry)] = code
    sow(ground, GROUND, 1)
    village = raster(unary_union([g for g, p in load("land_use") if p["class"] in ("residential", "farmyard", "school")]).buffer(6))

    for geometry, p in load("water"):
        if polygons(geometry):
            ground[raster(geometry)] = G["water"]
        elif p["class"] in STREAM:
            ground[raster(geometry.buffer(STREAM[p["class"]]))] = G["water"]
    water = ground == G["water"]

    segments = load("segment")
    rails = [(g, p) for g, p in segments if p["subtype"] == "rail"]
    roads = [(g, p) for g, p in segments if p["subtype"] == "road" and g.length > 0]
    for g, _ in rails:
        ground[raster(g.buffer(2.4))] = G["gravel"]
    for geometry, p in load("infrastructure"):
        if p["class"] == "parking":
            ground[raster(geometry)] = G["asphalt"]

    pavement = [g.buffer(ROADS[p["class"]][1] / 2 + WALK) for g, p in roads if ROADS[p["class"]][2]]
    ground[raster(unary_union(pavement)) & village] = G["sidewalk"]
    order = {name: i for i, name in enumerate(ROADS)}
    for g, p in sorted(roads, key=lambda r: order[r[1]["class"]]):
        name, width, _ = ROADS[p["class"]]
        cells = raster(g.buffer(width / 2))
        ground[cells] = G[name]
        if name == "path":
            ground[cells & water] = G["planks"]
    return ground, village, roads, rails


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


def place_buildings(ground):
    """Turn every group of touching buildings upright and keep the streets free."""
    source = [(polygons(g)[0], p) for g, p in load("building") if polygons(g)]
    source = [(g, p) for g, p in source if g.area >= 6]
    merged = polygons(unary_union([g.buffer(0.4) for g, _ in source]))
    tree = shapely.STRtree(merged)
    groups = [[] for _ in merged]
    for g, p in source:
        groups[tree.nearest(g.representative_point())].append((g, p))
    keep_free = np.isin(ground, list(ROAD | {G["sidewalk"], G["water"], G["path"], G["planks"]}))
    taken = np.zeros_like(keep_free)
    placed, dropped = [], 0
    for group in sorted(groups, key=lambda g: -sum(b.area for b, _ in g)):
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

        def cost(shift):
            hits = sum((keep_free[c] * 1.0 + taken[c] * 2.0).sum() for c in cells(*shift))
            return hits + 0.3 * math.hypot(*shift)

        shift = min(((dx, dy) for dx in range(-6, 7) for dy in range(-6, 7)), key=cost)
        for (x, y, mask), p in sorted(parts, key=lambda b: -b[0][2].sum()):
            x, y = x + shift[0], y + shift[1]
            free = np.zeros_like(mask)
            for j, i in zip(*np.nonzero(mask)):
                if 0 <= x + i < WIDTH and 0 <= y + j < HEIGHT:
                    free[j, i] = not keep_free[y + j, x + i] and not taken[y + j, x + i]
            free = tidy(free)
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
        near = np.full_like(field, far)
        x0, y0, x1, y1 = geometry.bounds
        reach = far + half
        box = np.s_[max(0, int(y0 - reach)):max(0, int(y1 + reach) + 1), max(0, int(x0 - reach)):max(0, int(x1 + reach) + 1)]
        part = near[box]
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
                near[top:bottom, left:right] = np.minimum(near[top:bottom, left:right], d)
        if filled:
            inside = raster(geometry)[box]
            part[inside] *= -1
        field[box] = np.minimum(field[box], part - half)
    return np.clip(np.round(field * 20) + 128, 0, 255).astype(np.uint8)


def land_cover(rails):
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
    for _, geometry, code in sorted(paint_land(), key=lambda l: (-(l[0] == 1), l[0], -l[1].area)):
        name = GROUND[code]
        land[fine(geometry)] = LAND.index("grass" if name == "lawn" else name)
    sow(land, LAND, 2)
    for g, _ in rails:
        land[fine(g.buffer(3.2))] = LAND.index("grass")
    return land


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


def describe_buildings(placed, ground):
    """Kind, storeys, roof and walls of each building; the renderer draws them from this.

    Storeys and roof shape come from the data where it has them. Without a roof shape the
    ridge runs along the longer side, as it does on nearly every house here.
    """
    out, places = [], []
    seen = aerial_facts()
    for x, y, mask, p in placed:
        osm = p["osm"].split("@")[0]
        rng = seeded("style", p["osm"].split("@")[0])
        area, kind = int(mask.sum()), p.get("class", "")
        cy, cx = min(HEIGHT - 1, max(0, y + mask.shape[0] // 2)), min(WIDTH - 1, max(0, x + mask.shape[1] // 2))
        yard = G["yard"] in ground[max(0, cy - 12):cy + 12, max(0, cx - 12):cx + 12]
        height = p.get("height") or 0
        floors = p.get("num_floors") or (2 if height > 5.6 or kind == "apartments" else 1 if height else rng.choices((1, 2), (62, 38))[0])
        roof = rng.choices(("anthrazit", "rot", "braun"), (44, 38, 18))[0]
        wall = rng.choices(("rot", "dunkel", "weiss", "creme", "grau", "sand"), (30, 12, 28, 14, 8, 8))[0]
        if yard:
            roof, wall = rng.choice(("rot", "rot", "anthrazit")), rng.choices(("rot", "dunkel", "fach"), (55, 20, 25))[0]
        roof = seen["roofs"].get(osm, roof)
        parts = rectangles(mask)
        for n, (a, b, w, h) in enumerate(parts):
            shape_ = p.get("roof_shape") or ("hipped" if rng.random() < 0.08 else "gabled")
            if kind in ("garage", "garages", "carport", "shed", "hut") or w * h < 30 or w < 5:
                form = "garage"
            elif kind in ("industrial", "warehouse", "commercial", "retail", "sports_hall") or area > 900:
                form = "halle"
            elif yard and w * h > 130:
                form = "scheune"
            else:
                form = "haus"
            if form == "haus" and n and w * h < 45:
                shape_ = "flat"
            ridge = "side" if w >= h * 0.95 or w > 16 else "front"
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


def doors_of(b):
    """Where the renderer puts the doors, in metres from the left."""
    if b["form"] != "haus" or b.get("ridge") == "front" and b["shape"] != "flat":
        return [b["w"] / 2]
    if b.get("doors") == 2:
        return [b["w"] / 2 - 1.6, b["w"] / 2 + 1.6]
    return [b["w"] * 0.32]


def door_paths(ground, taken, buildings):
    """Slab paths from the doors, and drives from the garages, to the street in front."""
    goal = ROAD | {G["sidewalk"], G["path"]}
    walks, drives = [], []
    for b in buildings:
        for door in doors_of(b):
            x, y = b["x"] + door, b["y"] + b["h"]
            if b.get("wing") and b["form"] != "garage" or not 0 <= x < WIDTH:
                continue
            for j in range(0, 18):
                if y + j >= HEIGHT or taken[y + j, int(x)] or ground[y + j, int(x)] == G["water"]:
                    break
                if int(ground[y + j, int(x)]) in goal:
                    line = LineString([(x, y), (x + 0.01, y + j + 1)])
                    (drives if b["form"] in ("garage", "scheune", "halle") else walks).append(line)
                    break
    return walks, drives


def garden_fences(ground, taken, roads, buildings, paths):
    """Fences, hedges and low walls around the front gardens, one kind for each house.

    The data knows only a few of them, so these are invented; the known ones are in walls().
    """
    houses = [b for b in buildings if b["form"] in ("haus", "scheune")]
    centres = shapely.STRtree([Point(b["x"] + b["w"] / 2, b["y"] + b["h"] / 2) for b in houses])
    closed = taken | np.isin(ground, list(ROAD | {G[n] for n in ("water", "sidewalk", "path", "planks", "yard", "pitch")}))
    for line, room in paths:
        closed |= raster(line.buffer(room))
    lawn = (ground == G["lawn"]) & ~closed
    out = []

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
                    if ok and owner is not None and run:  # The border between two gardens.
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


def walls(ground, taken):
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
    grown = shut.copy()
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        grown |= np.roll(shut, (dy, dx), (0, 1))
    result = []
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
            if any(road[int(a[1] + (b[1] - a[1]) * t), int(a[0] + (b[0] - a[0]) * t)] for t in np.linspace(0, 1, 9)):
                out.append([kind, run])
                run = [b]
            else:
                run.append(b)
        out.append([kind, run])
    return [[kind, run] for kind, run in out if len(run) > 1]


def road_marks(roads):
    """Zebra crossings and traffic lights, each with the direction and width of its street."""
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
        (zebras if p["class"] == "crossing" else lights).append(mark)
    return zebras, lights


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


def plant(ground, taken, roads, rails, paths, buildings, barriers, lights, zebras, village):
    """Trees, bushes and street furniture, as [kind, x, y] with the foot of each in metres."""
    things = []
    blocked = taken | np.isin(ground, list(ROAD | {G[n] for n in ("water", "sidewalk", "path", "planks")}))
    for g, _ in rails:
        blocked |= raster(g.buffer(5))
    for line, room in paths:
        blocked |= raster(line.buffer(room))
    for _, line in barriers:
        blocked |= raster(LineString(line).buffer(0.8))

    def put(kind, x, y, room=0):
        cx, cy = math.floor(x), math.floor(y)
        if not (room <= cx < WIDTH - room and room <= cy < HEIGHT - room):
            return False
        if blocked[cy - room:cy + room + 1, cx - room:cx + room + 1].any() or blocked[max(0, int(y - 0.1)), cx]:
            return False
        blocked[cy, cx] = True
        things.append([kind, round(float(x), 2), round(float(y), 2)])
        return True

    no_go = ROAD | {G["water"], G["path"], G["planks"]}
    for g, p in load("infrastructure"):
        c = g.centroid
        if p["class"] in ("parking", "wall", "retaining_wall", "hedge", "fence", "crossing", "traffic_signals", "gate") or not (0 <= c.x < WIDTH and 0 <= c.y < HEIGHT):
            continue
        spots = [(c.x + dx, c.y + dy) for dx in range(-8, 9) for dy in range(-8, 9)]
        spots = [(x, y) for x, y in spots if 1 <= x < WIDTH - 1 and 1 <= y < HEIGHT - 1 and not taken[int(y), int(x)]
                 and not {int(v) for v in ground[int(y) - 1:int(y) + 1, int(x) - 1:int(x) + 2].flat} & no_go]
        if spots:
            put(p["class"], *min(spots, key=lambda s: math.dist(s, (c.x, c.y))))

    def beside(x, y, u, v, width, along=0):
        """The first free square beside a street, seen from a point on it."""
        for far in np.arange(width / 2 + 0.8, width / 2 + 5, 0.4):
            a, b = round(float(x - v * far + u * along), 2), round(float(y + u * far + v * along), 2)
            if 1 <= a < WIDTH - 1 and 1 <= b < HEIGHT - 1 and not taken[int(b), int(a)] and \
                    not {int(ground[int(b), int(a)]), int(ground[int(b - 0.1), int(a)])} & no_go:
                return a, b
        return None

    for x, y, u, v, width in lights:
        for way in (1, -1):
            if spot := beside(x, y, u * way, v * way, width):
                things.append(["traffic_light", round(spot[0], 2), round(spot[1], 2)])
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
                    if inside is not None and now != inside and q.x > 320 and \
                            all(math.dist((q.x, q.y), t[1:3]) > 120 for t in things if t[0] == "place_sign"):
                        n = line.interpolate(at + 1)
                        d = q.distance(n) or 1
                        if spot := beside(q.x, q.y, (n.x - q.x) / d, (n.y - q.y) / d, 9.5):
                            things.append(["place_sign", round(spot[0], 2), round(spot[1], 2)])
                            blocked[int(spot[1]) - 1:int(spot[1]) + 1, int(spot[0]) - 3:int(spot[0]) + 4] = True
                    inside = now

    def clear(x, y, country=False):
        return not blocked[int(y), int(x)] or ground[int(y), int(x)] == G["sidewalk"] and not taken[int(y), int(x)] if not country \
            else not village[int(y), int(x)] and not blocked[int(y), int(x)]

    for t in signs(roads, zebras, beside, clear):
        things.append(t)
        blocked[int(t[2]), int(t[1])] = True

    # Cars in the car parks and in front of the garages.
    lanes = unary_union([g.buffer(ROADS[p["class"]][1] / 2) for g, p in roads if p["class"] in PAVED | {"service"}])
    for g, p in load("infrastructure"):
        if p["class"] == "parking":
            x0, y0, x1, y1 = g.buffer(-1.5).bounds if not g.buffer(-1.5).is_empty else (0, 0, 0, 0)
            for y in np.arange(y0 + 5, y1, 11):
                for x in np.arange(x0 + 2.5, x1 - 2, 4.6):
                    if 3 < x < WIDTH - 3 and 6 < y < HEIGHT - 1 and seeded("car", int(x), int(y)).random() < 0.45 and \
                            g.contains(shapely.box(x - 2, y - 3.5, x + 2, y)) and \
                            not lanes.intersects(shapely.box(x - 1.5, y - 3.5, x + 1.5, y)) and not taken[int(y) - 4:int(y) + 1, int(x) - 2:int(x) + 3].any():
                        things.append(["car", round(float(x), 2), round(float(y), 2)])
    for b in buildings:
        if b["form"] == "garage" and seeded("drive", b["x"], b["y"]).random() < 0.4:
            x, y = b["x"] + b["w"] / 2, b["y"] + b["h"] + 6
            if 3 < x < WIDTH - 3 and y < HEIGHT - 1:
                room = np.s_[b["y"] + b["h"]:int(y) + 2, int(x) - 2:int(x) + 2]
                if not taken[room].any() and not np.isin(ground[room], list(no_go | {G["sidewalk"]})).any():
                    things.append(["car", round(x, 2), round(y, 2)])
                    blocked[room] = True

    # Lamps along the streets of the village.
    for g, p in roads:
        if p["class"] not in ("residential", "tertiary", "living_street"):
            continue
        for line in getattr(g, "geoms", [g]):
            for at in range(12, int(line.length), 34):
                a, b = line.interpolate(at), line.interpolate(at + 0.5)
                off = (ROADS[p["class"]][1] / 2 + 1.1) * 2
                x, y = a.x - (b.y - a.y) * off, a.y + (b.x - a.x) * off
                if 0 <= x < WIDTH and 0 <= y < HEIGHT and not taken[int(y), int(x)] and int(ground[int(y), int(x)]) not in no_go \
                        and int(ground[max(0, int(y - 0.1)), int(x)]) not in no_go:
                    if not blocked[int(y), int(x)] or ground[int(y), int(x)] == G["sidewalk"]:
                        things.append(["street_lamp", round(x, 2), round(y, 2)])
                        blocked[int(y), int(x)] = True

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
    rng = random.Random(7)
    for x, y, needles in seen["trees"]:
        if ground[min(HEIGHT - 1, y), min(WIDTH - 1, x)] != G["forest"]:
            put("spruce" if needles else rng.choices(("tree", "blossom", "bush"), (74, 8, 18))[0], x + rng.random(), y + rng.random())
    for b in buildings:  # Bushes at the corners of the houses.
        if b["form"] in ("haus", "scheune"):
            for x in (b["x"] - 1, b["x"] + b["w"] + 1):
                if rng.random() < 0.4:
                    put("bush", x, b["y"] + b["h"] + rng.random())
            if b["form"] == "haus" and not b.get("wing"):  # The front garden
                doors = doors_of(b)
                for at in np.arange(1.2, b["w"] - 1, 2.2):
                    if rng.random() < 0.5 and all(abs(at - d) > 1.9 for d in doors):
                        put(rng.choices(("hydrangea", "box", "bush", "thuja"), (38, 30, 24, 8))[0], b["x"] + at, b["y"] + b["h"] + 1.3 + rng.random() * 0.5)
                if rng.random() < 0.4:
                    x, y = b["x"] + b["w"] + 2.6, b["y"] + b["h"] - rng.random()
                    if 3 < x < WIDTH - 3 and y < HEIGHT - 1 and not blocked[int(y), int(x) - 2:int(x) + 3].any():
                        put("bins", x, y)
                        blocked[int(y), int(x) - 2:int(x) + 3] = True
            if b["form"] == "haus" and not b.get("wing"):  # Life in the garden behind and beside the house.
                for _ in range(rng.choice((1, 2, 2, 3))):
                    kind = rng.choices(("flowerbed", "vegetables", "table", "trampoline", "laundry", "woodpile", "garden_shed", "swing"),  # invented
                                       (30, 18, 14, 9, 8, 9, 8, 4))[0]
                    for _ in range(6):
                        x, y = b["x"] + rng.uniform(-7, b["w"] + 7), b["y"] + rng.uniform(-9, b["h"] + 6)
                        if 3 < x < WIDTH - 3 and 3 < y < HEIGHT - 3 and ground[int(y), int(x)] == G["lawn"] and put(kind, x, y, 2):
                            blocked[int(y) - 2:int(y) + 2, int(x) - 2:int(x) + 3] = True
                            break
    scrub = np.zeros(ground.shape, bool)
    for g, p in load("land"):
        if p["class"] == "tree":
            put("tree", g.x, g.y)
        elif p["class"] == "tree_row":
            for at in range(0, int(g.length), 9):
                q = g.interpolate(at)
                put("tree", q.x, q.y)
        elif p["class"] == "scrub":
            scrub |= raster(g)
    for y in range(1, HEIGHT - 5, 5):
        for x in range(1, WIDTH - 5, 5):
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
    for y, x in zip(*np.nonzero(near_water & np.isin(ground, list(GREEN)))):
        luck = rng.random()
        if luck < 0.12:
            put("reeds", x + 0.5, y + 0.9)
        elif luck < 0.128:
            put("willow", x + 0.5, y + 0.9)
    return sorted(things, key=lambda t: (t[2], t[1]))


def reachable(ground, taken, roads):
    """The squares a car can reach from the village without leaving the roads."""
    open_road = np.isin(ground, list(ROAD)) & ~taken
    fits = np.ones_like(open_road)
    padded = np.pad(open_road, 1)
    for dy, dx in ((0, 0), (0, 1), (1, 0), (1, 1)):  # A car is less than two metres wide.
        fits &= padded[dy + 1:dy + 1 + HEIGHT, dx + 1:dx + 1 + WIDTH]
    ys, xs = np.nonzero(fits)
    through = unary_union([g for g, p in roads if p["class"] == "tertiary"])
    middle = through.interpolate(through.project(Point(WIDTH / 2, HEIGHT / 2)))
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
    xs = [q.x for rail, p in rails if any("is_bridge" in f["values"] for f in p.get("rail_flags", []))
          for road, r in roads if r["class"] == "tertiary" and road.intersects(rail)
          for q in getattr(road.intersection(rail), "geoms", [road.intersection(rail)])]
    xs = [x for x in xs if 0 <= x < WIDTH]
    return [[round(min(xs) - 7), round(max(xs) + 7)]] if xs else []


def drains(roads):
    """Gullies in the gutter, on both sides in turn, as [x, y, direction of the street]."""
    out = []
    streets = [(g, p) for g, p in roads if ROADS[p["class"]][2]]
    everything = unary_union([g.buffer(ROADS[p["class"]][1] / 2) for g, p in roads if p["class"] in PAVED])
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


def signs(roads, zebras, beside, clear):
    """Street furniture as it stands in Germany: [kind, x, y] and the names on a street sign.

    The names and the zebra crossings are real; which traffic sign stands at a junction
    follows from the kind of the streets and is not known from the data.
    """
    out = []

    def put(kind, spot, room, *more):
        if spot and clear(*spot) and all(math.dist(spot, t[1:3]) > (room if t[0] == kind else 1.6) for t in out):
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
            if o["class"] in ("tertiary", "primary") and p["class"] in ("residential", "living_street", "unclassified", "service"):
                put("give_way", beside(n.x, n.y, -u, -v, width, -2), 20)
                put("living_street" if p["class"] == "living_street" else "zone30", beside(n.x, n.y, u, v, width, 5), 40)
                k = cross.project(q) - 24
                if k > 1:
                    a, b = cross.interpolate(k), cross.interpolate(k + 0.5)
                    e = a.distance(b) or 1
                    put("priority", beside(a.x, a.y, (b.x - a.x) / e, (b.y - a.y) / e, widths[id(cross)]), 110)
    for x, y, u, v, width in zebras:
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
    raw = np.array(Image.open(HERE / "source" / "height.png")).astype(np.float32) / 256
    w, h = WIDTH // 4 + 1, HEIGHT // 4 + 1
    fine = np.array(Image.fromarray(raw).resize((w, h), Image.BICUBIC, box=(0.375, 0.375, 0.375 + w / 4, 0.375 + h / 4)))
    # Soft passes hide the steps of the coarse data.
    for _ in range(12):
        p = np.pad(fine, 1, mode="edge")
        fine = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + 4 * fine) / 8
    whole = np.round(fine * 256).astype(int)
    Image.fromarray(np.dstack([whole >> 8, whole & 255, whole * 0]).astype(np.uint8)).save(OUT / "height.png", optimize=True)


def points(line):
    return [[round(x, 1), round(y, 1)] for x, y in line.simplify(0.2).coords]


def build():
    ground, village, roads, rails = build_ground()
    placed, taken, dropped = place_buildings(ground)
    buildings, places = describe_buildings(placed, ground)
    walks, drives = door_paths(ground, taken, buildings)
    paths = [(line, 1.4) for line in walks] + [(line, 2.4) for line in drives]
    barriers = off_road(garden_fences(ground, taken, roads, buildings, paths) + walls(ground, taken), ground)
    zebras, lights = road_marks(roads)
    things = plant(ground, taken, roads, rails, paths, buildings, barriers, lights, zebras, village)
    seen, fits, start = reachable(ground, taken, roads)

    parking = [(g, 0) for g, p in load("infrastructure") if p["class"] == "parking"]
    water = [(g, 0 if polygons(g) else STREAM[p["class"]]) for g, p in load("water") if polygons(g) or p["class"] in STREAM]
    kinds = {"asphalt": parking, "slabs": [(line, 0.8) for line in walks] + [(line, 1.6) for line in drives], "dirt": []}
    for g, p in roads:
        kinds[surface_of(p)].append((g, ROADS[p["class"]][1] / 2))
    edges = np.dstack([edge_field(water), edge_field(kinds["asphalt"]), edge_field(kinds["dirt"])])
    beside = [(g, ROADS[p["class"]][1] / 2 + WALK) for g, p in roads if ROADS[p["class"]][2]]
    pavement = edge_field(beside)
    pavement[~village] = 255
    slabs = np.minimum(pavement, edge_field(kinds["slabs"]))

    frame = shapely.box(-20, -20, WIDTH + 20, HEIGHT + 20)
    names, main, through = {}, [], []
    for g, p in roads:
        for line in getattr(g, "geoms", [g]):
            if p.get("name"):
                names.setdefault(p["name"], []).append(points(line))
            if p["class"] in ("primary", "secondary"):
                main.append(points(line))
            if p["class"] == "tertiary":
                through.append(points(line))
    tracks = [points(line) for g, _ in rails for line in getattr(g.intersection(frame), "geoms", [g.intersection(frame)])]
    world = {
        "attribution": "© OpenStreetMap contributors", "licence": "ODbL-1.0", "width": WIDTH, "height": HEIGHT,
        "start": {"x": start[0], "y": start[1]}, "land": LAND, "rails": tracks, "railBridges": rail_bridges(roads, rails),
        "mainRoads": main, "throughRoads": through, "zebras": zebras, "drains": drains(roads), "lowest": LOW, "lights": lights, "pitches": pitches(), "barriers": barriers, "places": places, "streets": dict(sorted(names.items())), "buildings": buildings, "things": things,
    }
    OUT.mkdir(parents=True, exist_ok=True)
    write_heights()
    Image.fromarray(land_cover(rails)).save(OUT / "land.png", optimize=True)
    Image.fromarray(edges).save(OUT / "edges.png", optimize=True)
    Image.fromarray(slabs).save(OUT / "walks.png", optimize=True)
    rows = [f"{json.dumps(k)}:" + ("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in v) + "\n]"
            if isinstance(v, list) and k != "land" else json.dumps(v, ensure_ascii=False, separators=(",", ":"))) for k, v in world.items()]
    (OUT / "world.json").write_text("{\n" + ",\n".join(rows) + "\n}\n")
    report = {"buildings": len(placed), "without room": dropped, "parts": Counter(b["form"] for b in buildings),
              "things": Counter(t[0] for t in things), "barriers": Counter(b[0] for b in barriers), "zebras": len(zebras), "streets": len(names), "start": start,
              "rail bridges": world["railBridges"], "reachable by car": round(float(seen.sum() / fits.sum()), 4)}
    return {"ground": ground, "taken": taken, "edges": edges, "world": world, "seen": seen, "report": report}


if __name__ == "__main__":
    for key, value in build()["report"].items():
        print(f"{key}: {dict(value) if isinstance(value, Counter) else value}")
