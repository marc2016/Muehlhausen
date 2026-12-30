"""Turn the OpenStreetMap data in tools/map/source/ into the map of the game.

Positions are in metres from the top left corner. The result is written to
frontend/public/map/ and is the same on every run:

- land.png: what covers the ground, one pixel for half a metre, as a number from LAND
- edges.png: distance to the edge of water (red), paved road (green) and dirt road (blue),
  one pixel per metre: 128 is the edge, 20 steps are a metre, smaller is inside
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
GREEN = {G[n] for n in ("grass", "lawn", "meadow", "forest")}
ROAD = {G[n] for n in ("track", "paving", "asphalt", "main_road")}
PAVED = {"pedestrian", "living_street", "unclassified", "residential", "tertiary", "secondary", "primary"}

# Class of road: ground, width in tiles, pavement beside it inside the village. A car is
# about two tiles wide, so every street and track leaves room for one.
ROADS = {
    "steps": ("path", 2, False), "path": ("path", 2, False), "footway": ("path", 2, False),
    "cycleway": ("path", 3, False), "pedestrian": ("paving", 4, False), "unknown": ("path", 2, False),
    "track": ("track", 4, False), "service": ("asphalt", 4, False), "living_street": ("paving", 5, False),
    "unclassified": ("asphalt", 5, False), "residential": ("asphalt", 6, True), "tertiary": ("asphalt", 7, True),
    "secondary": ("main_road", 8, True), "primary": ("main_road", 9, False),
}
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

    pavement = [g.buffer(ROADS[p["class"]][1] / 2 + 1.2) for g, p in roads if ROADS[p["class"]][2]]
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
    """Kind, roof and walls of each building; the renderer draws them from this."""
    out, places = [], []
    for x, y, mask, p in placed:
        rng = seeded("style", p["osm"].split("@")[0])
        area, kind = int(mask.sum()), p.get("class", "")
        cy, cx = min(HEIGHT - 1, max(0, y + mask.shape[0] // 2)), min(WIDTH - 1, max(0, x + mask.shape[1] // 2))
        yard = G["yard"] in ground[max(0, cy - 12):cy + 12, max(0, cx - 12):cx + 12]
        roof = rng.choices(("rot", "schiefer", "braun"), (50, 28, 22))[0]
        wall = "fach" if yard and rng.random() < 0.6 else rng.choices(("ziegel", "putz", "fach"), (42, 34, 24))[0]
        parts = rectangles(mask)
        for n, (a, b, w, h) in enumerate(parts):
            if kind in ("garage", "garages", "carport", "shed", "hut") or w * h < 30 or w < 7:
                form = "garage"
            elif kind in ("industrial", "warehouse", "commercial") or area > 900:
                form = "halle"
            elif yard and w * h > 130:
                form = "scheune"
            else:
                form = "haus"
            entry = {"x": x + a, "y": y + b, "w": w, "h": h, "form": form, "roof": roof, "wall": wall}
            if n:
                entry["wing"] = 1
            out.append(entry)
        if p.get("name") and parts:
            a, b, w, h = parts[0]
            places.append({"name": p["name"], "x": x + a + w / 2, "y": y + b + h + 1})
    return out, sorted(places, key=lambda p: p["name"])


def door_of(b):
    """Where the renderer puts the door, in metres from the left."""
    if b["form"] in ("garage", "halle", "scheune") or b["w"] <= b["h"] * 1.15 and b["w"] <= 16:
        return b["w"] / 2
    return 2.6


def door_paths(ground, taken, buildings):
    """Dirt paths from the doors to the street in front of them."""
    goal = ROAD | {G["sidewalk"], G["path"]}
    lines = []
    for b in buildings:
        x, y = b["x"] + door_of(b), b["y"] + b["h"]
        if b.get("wing") or not 0 <= x < WIDTH:
            continue
        for j in range(0, 16):
            if y + j >= HEIGHT or taken[y + j, int(x)] or ground[y + j, int(x)] == G["water"]:
                break
            if int(ground[y + j, int(x)]) in goal:
                lines.append(LineString([(x, y), (x + 0.01, y + j + 1)]))
                break
    return lines


def plant(ground, taken, roads, rails, paths, buildings):
    """Trees, bushes and street furniture, as [kind, x, y] with the foot of each in metres."""
    things = []
    blocked = taken | np.isin(ground, list(ROAD | {G[n] for n in ("water", "sidewalk", "path", "planks")}))
    for g, _ in rails:
        blocked |= raster(g.buffer(5))
    for line in paths:
        blocked |= raster(line.buffer(1.2))

    def put(kind, x, y, room=0):
        cx, cy = math.floor(x), math.floor(y)
        if not (room <= cx < WIDTH - room and room <= cy < HEIGHT - room):
            return False
        if blocked[cy - room:cy + room + 1, cx - room:cx + room + 1].any():
            return False
        blocked[cy, cx] = True
        things.append([kind, round(float(x), 2), round(float(y), 2)])
        return True

    no_go = ROAD | {G["water"], G["path"], G["planks"]}
    for g, p in load("infrastructure"):
        c = g.centroid
        if p["class"] == "parking" or not (0 <= c.x < WIDTH and 0 <= c.y < HEIGHT):
            continue
        spots = [(c.x + dx, c.y + dy) for dx in range(-8, 9) for dy in range(-8, 9)]
        spots = [(x, y) for x, y in spots if 1 <= x < WIDTH - 1 and 1 <= y < HEIGHT - 1 and not taken[int(y), int(x)]
                 and not {int(v) for v in ground[int(y) - 1:int(y) + 1, int(x) - 1:int(x) + 2].flat} & no_go]
        if spots:
            put(p["class"], *min(spots, key=lambda s: math.dist(s, (c.x, c.y))))

    # Lamps and place name signs along the streets of the village.
    for g, p in roads:
        if p["class"] not in ("residential", "tertiary", "living_street"):
            continue
        for line in getattr(g, "geoms", [g]):
            for at in range(12, int(line.length), 34):
                a, b = line.interpolate(at), line.interpolate(at + 0.5)
                off = (ROADS[p["class"]][1] / 2 + 1) * 2
                x, y = a.x - (b.y - a.y) * off * 1.05, a.y + (b.x - a.x) * off * 1.05
                if 0 <= x < WIDTH and 0 <= y < HEIGHT and not taken[int(y), int(x)] and int(ground[int(y), int(x)]) not in no_go \
                        and int(ground[max(0, int(y - 0.1)), int(x)]) not in no_go:
                    if not blocked[int(y), int(x)] or ground[int(y), int(x)] == G["sidewalk"]:
                        things.append(["street_lamp", round(x, 2), round(y, 2)])
                        blocked[int(y), int(x)] = True

    rng = random.Random(7)
    for b in buildings:  # Bushes at the corners of the houses.
        if b["form"] in ("haus", "scheune"):
            for x in (b["x"] - 1, b["x"] + b["w"] + 1):
                if rng.random() < 0.55:
                    put("bush", x, b["y"] + b["h"] + rng.random())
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
                if luck < 0.075:
                    put(rng.choices(("tree", "blossom", "spruce"), (62, 22, 16))[0], px, py, 1)
                elif luck < 0.13:
                    put("bush", px, py)
            elif code in ("grass", "meadow") and luck < 0.016:
                put(rng.choice(("tree", "tree", "bush", "blossom")), px, py, 1)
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


def points(line):
    return [[round(x, 1), round(y, 1)] for x, y in line.simplify(0.2).coords]


def build():
    ground, village, roads, rails = build_ground()
    placed, taken, dropped = place_buildings(ground)
    buildings, places = describe_buildings(placed, ground)
    paths = door_paths(ground, taken, buildings)
    things = plant(ground, taken, roads, rails, paths, buildings)
    seen, fits, start = reachable(ground, taken, roads)

    parking = [(g, 0) for g, p in load("infrastructure") if p["class"] == "parking"]
    water = [(g, 0 if polygons(g) else STREAM[p["class"]]) for g, p in load("water") if polygons(g) or p["class"] in STREAM]
    paved = [(g, ROADS[p["class"]][1] / 2) for g, p in roads if p["class"] in PAVED]
    dirt = [(g, ROADS[p["class"]][1] / 2) for g, p in roads if p["class"] not in PAVED]
    edges = np.dstack([edge_field(water), edge_field(paved + parking), edge_field(dirt + [(l, 0.8) for l in paths])])

    frame = shapely.box(-20, -20, WIDTH + 20, HEIGHT + 20)
    names, main = {}, []
    for g, p in roads:
        for line in getattr(g, "geoms", [g]):
            if p.get("name"):
                names.setdefault(p["name"], []).append(points(line))
            if p["class"] in ("primary", "secondary"):
                main.append(points(line))
    tracks = [points(line) for g, _ in rails for line in getattr(g.intersection(frame), "geoms", [g.intersection(frame)])]
    world = {
        "attribution": "© OpenStreetMap contributors", "licence": "ODbL-1.0", "width": WIDTH, "height": HEIGHT,
        "start": {"x": start[0], "y": start[1]}, "land": LAND, "rails": tracks, "railBridges": rail_bridges(roads, rails),
        "mainRoads": main, "places": places, "streets": dict(sorted(names.items())), "buildings": buildings, "things": things,
    }
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(land_cover(rails)).save(OUT / "land.png", optimize=True)
    Image.fromarray(edges).save(OUT / "edges.png", optimize=True)
    rows = [f"{json.dumps(k)}:" + ("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in v) + "\n]"
            if isinstance(v, list) and k != "land" else json.dumps(v, ensure_ascii=False, separators=(",", ":"))) for k, v in world.items()]
    (OUT / "world.json").write_text("{\n" + ",\n".join(rows) + "\n}\n")
    report = {"buildings": len(placed), "without room": dropped, "parts": Counter(b["form"] for b in buildings),
              "things": Counter(t[0] for t in things), "streets": len(names), "start": start,
              "rail bridges": world["railBridges"], "reachable by car": round(float(seen.sum() / fits.sum()), 4)}
    return {"ground": ground, "taken": taken, "edges": edges, "world": world, "seen": seen, "report": report}


if __name__ == "__main__":
    for key, value in build()["report"].items():
        print(f"{key}: {dict(value) if isinstance(value, Counter) else value}")
