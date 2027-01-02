"""The inner city of Unna inside its ring, see source/town/centre.json: car parks with bays, paved yards, cobbled lanes.

It works on the finished map, so that no house moves or gets another number.
"""

import json
import random
from functools import lru_cache
from pathlib import Path

import area_town
import numpy as np
import oldtown
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point, Polygon, shape

HERE = Path(__file__).parent / "source" / "town"
LEFT = -area_town.BEFORE  # The rasters of the town begin here.
BAY, DEEP, LANE = 4, 5.8, 6  # metres: width and depth of a bay, and the lane between two rows
# What a garden has and a paved yard has not
GARDEN = {"gnome", "bird_house", "windmill", "bird_bath", "sundial", "table", "fire_bowl", "water_butt", "vegetables", "rose_arch", "sandpit",
          "garden_bench", "garden_shed", "raised_bed", "flowerbed", "canopy_swing", "hammock", "laundry", "barbecue", "pool", "pond", "swing",
          "hydrangea", "greenhouse", "loungers", "trampoline", "compost", "lantern", "bush", "spruce", "box"}
# Of these, what belongs to a plot of one's own and not to a square
PLOT = GARDEN - {"bush", "lantern", "hydrangea", "box", "spruce", "flowerbed", "table"}
FENCES = {"hedge", "fence", "mesh", "white"}
# On a car park these stay, and a bay keeps clear of them.
FIXED = {"street_lamp", "street_sign", "parking_sign", "tree", "blossom", "traffic_light", "crossing", "bus_stop", "cabinet", "information"}


@lru_cache
def plan():
    return json.loads((HERE / "centre.json").read_text())


def features(kind):
    """What the map data of the town hold, in metres of the whole map."""
    data = json.loads((HERE / f"{kind}.geojson").read_text())
    return [(shapely.transform(shape(f["geometry"]), lambda at: area_town.to_tiles(at) + [LEFT, 0]), f["properties"]) for f in data["features"]]


def left_out(geometry):
    return any(shapely.box(*box).intersects(geometry) for box in plan()["left_out"])


@lru_cache
def car_parks():
    """Those of the data and those drawn by hand, without the ones that others build."""
    known = [g for g, p in features("infrastructure") if p["class"] == "parking" and g.geom_type == "Polygon"]
    gone = [Point(at) for at in plan()["car_parks_out"]]
    known = [g for g in known if not any(g.contains(q) for q in gone)]
    # Only what lies wholly in this part of the map: east of it Uelzen begins.
    here = shapely.box(LEFT + 3, 0, LEFT + area_town.GROWN - 3, area_town.HEIGHT)
    return [g for g in known + [Polygon(ring) for ring in plan()["car_parks"]] if not left_out(g) and here.contains(g)]


@lru_cache
def wall():
    return Polygon(oldtown.plan()["wall"])


def lanes(widths):
    """The streets. The lanes of the car parks are not among them: the rows of bays leave their own."""
    roads = [(g, p) for g, p in features("segment") if p["subtype"] == "road" and p["class"] in widths and p["class"] != "service"]
    return shapely.union_all([g.buffer(widths[p["class"]][1] / 2 - 0.4) for g, p in roads if widths[p["class"]][0] != "path"])


def rows(park, shut, taken):
    """The bays of a car park as rows of [left, foot, free?]: the pattern that holds most of them."""
    x0, y0, x1, y1 = park.bounds
    free = park.buffer(-0.3).difference(shut)
    shapely.prepare(free)
    best = []
    for down in np.arange(0, 2 * DEEP + LANE, 1.0):
        for along in (0, 1, 2):
            found = []
            foot, n = y0 + DEEP + down - (2 * DEEP + LANE), 0
            while foot <= y1:
                row = []
                for left in np.arange(x0 + along, x1 - BAY, BAY):
                    bay = shapely.box(left + 0.1, foot - DEEP, left + BAY - 0.1, foot)
                    row.append((float(left), free.contains(bay) and not any(bay.contains(q) for q in taken.geoms)))
                # Runs of fewer than three bays are no row.
                run = 0
                for i in range(len(row) + 1):
                    if i < len(row) and row[i][1]:
                        run += 1
                        continue
                    if run >= 3:
                        found.append((round(float(foot), 1), [left for left, _ in row[i - run:i]]))
                    run = 0
                foot += DEEP if n % 2 == 0 else DEEP + LANE
                n += 1
            if sum(len(r) for _, r in found) > sum(len(r) for _, r in best):
                best = found
    return best


def park_cars(world, widths):
    """Takes the scattered cars off the car parks and puts rows of bays with cars in their place; returns the car parks with bays."""
    things, parks = world["things"], car_parks()
    ground = shapely.union_all([g.buffer(1.5) for g in parks])
    shapely.prepare(ground)
    things[:] = [t for t in things if t[0] != "car" or not ground.contains(Point(t[1:3]))]
    around = shapely.box(*ground.bounds)
    houses = [shapely.box(b["x"] - 1, b["y"] - 6, b["x"] + b["w"] + 1, b["y"] + b["h"] + 2.5) for b in world["buildings"]]
    shut = shapely.union_all([h for h in houses if h.intersects(around)] + [lanes(widths)])
    fixed = shapely.MultiPoint([t[1:3] for t in things if t[0] in FIXED and ground.contains(Point(t[1:3]))]).buffer(1.2)
    fixed = shapely.MultiPolygon([fixed] if fixed.geom_type == "Polygon" else list(fixed.geoms))
    standing = [Point(t[1:3]) for t in things if t[0] not in FIXED and ground.contains(Point(t[1:3]))]
    frame = shapely.box(*plan()["frame"])
    used = []
    for park in sorted(parks, key=lambda g: g.bounds):
        found = rows(park, shut.union(fixed), shapely.MultiPoint(standing))
        if sum(len(row) for _, row in found) < 4:  # One parks on the paving or beside the house there.
            continue
        used.append(park)
        for foot, row in found:
            luck = random.Random(f"bays {row[0]} {foot}")
            share = plan()["share"][0 if frame.contains(park.centroid) else 1]
            for left in row:
                if luck.random() < share:
                    things.append(["car", round(left + BAY / 2, 2), round(foot - 0.3 - 0.1 * luck.randrange(5), 2)])
            world["bays"] += [[round(left, 2), foot - DEEP, round(left, 2), foot] for left in [*row, row[-1] + BAY]]
    return used


def raster(shapes, size, fine, west):
    """The shapes as a mask of `size`, with `fine` pixels per metre, which begins `west` metres left of the origin."""
    img = Image.new("1", size[::-1])
    pen = ImageDraw.Draw(img)
    for g in shapes:
        for p in getattr(g, "geoms", [g]):
            if p.geom_type == "Polygon" and not p.is_empty:
                pen.polygon([((x + west) * fine - 0.5, y * fine - 0.5) for x, y in p.exterior.coords], fill=1)
                for hole in p.interiors:
                    pen.polygon([((x + west) * fine - 0.5, y * fine - 0.5) for x, y in hole.coords], fill=0)
    return np.array(img)


def gardens(land, names, west):
    """What lies inside the old wall, and the gardens there that the plan keeps green."""
    return raster([wall()], land.shape, 2, west), raster([Polygon(ring).buffer(-5).buffer(5) for ring in plan()["gardens"]], land.shape, 2, west)


def laid(name, land, west):
    """Where the plan lays this cover by hand."""
    return raster([Polygon(ring) for ring in plan()[name]], land.shape, 2, west)


def pave(world, land, names, asphalt):
    """Paves the yards of the old town, cobbles its lanes and lays what the plan draws by hand. `land` has two pixels per metre, `asphalt` holds the edges of the streets."""
    west = world["west"]
    inside, garden = gardens(land, names, west)
    yards = inside & ~garden & np.isin(land, [names.index("grass"), names.index("meadow")])
    land[yards] = names.index("paving")
    land[inside & garden & (land == names.index("paving"))] = names.index("grass")
    for name in ("grass", "paving"):
        land[laid(name, land, west)] = names.index(name)
    # The lanes inside the wall are cobbled: wherever the streets are of asphalt there.
    tarred = np.kron(asphalt < 128, np.ones((2, 2), bool))
    land[tarred & raster([wall().buffer(plan()["cobbles_beyond"])], land.shape, 2, west)] = names.index("cobbles")

    def paved(x, y):
        return yards[int(y * 2), int((x + west) * 2)]

    things, barriers = world["things"], world["barriers"]
    things[:] = [t for t in things if t[0] not in GARDEN or not wall().contains(Point(t[1:3])) or not paved(*t[1:3])]
    # What never stands on stone goes from the older paving too.
    stone = inside & np.isin(land, [names.index("paving"), names.index("cobbles")])
    things[:] = [t for t in things if t[0] not in PLOT or not stone[int(t[2] * 2), int((t[1] + west) * 2)]]
    barriers[:] = [b for b in barriers if b[0] not in FENCES or not wall().contains(LineString(b[1])) or not any(paved(*q) for q in b[1])]
    # Trees for the wide yards, which would be bare without them
    x0, y0, x1, y1 = (int(v) for v in wall().bounds)
    houses = shapely.union_all([shapely.box(b["x"] - 3, b["y"] - 7, b["x"] + b["w"] + 3, b["y"] + b["h"] + 4) for b in world["buildings"]
                                if x0 - 20 < b["x"] < x1 + 20 and y0 - 20 < b["y"] < y1 + 20])
    shapely.prepare(houses)
    hard = shapely.union_all([g.buffer(2.5) for g in car_parks()] + [shapely.box(*box) for box in plan()["left_out"] + plan()["squares"]])
    stone = inside & (land == names.index("paving"))  # Trees do not stand on cobbles.
    near = shapely.STRtree([Point(t[1:3]) for t in things])
    for y in range(y0, y1, 9):
        for x in range(x0, x1, 9):
            luck = random.Random(f"yard {x} {y}")
            q = Point(x + luck.uniform(0, 5), y + luck.uniform(0, 5))
            room = np.s_[int(q.y * 2) - 7:int(q.y * 2) + 8, int((q.x + west) * 2) - 7:int((q.x + west) * 2) + 8]
            if luck.random() < plan()["trees"] and stone[room].all() and not houses.contains(q) and not hard.contains(q) \
                    and not len(near.query(q, "dwithin", 5)):
                things.append([luck.choice(("tree", "tree", "blossom", "planter")), round(q.x, 1), round(q.y, 1)])


def bins(world, land, names, asphalt, widths, used):
    """Waste baskets for the inner city: beside benches, around the squares, along the lanes and at the car parks."""
    west, things = world["west"], world["things"]
    x0, y0, x1, y1 = plan()["frame"]
    frame = shapely.box(x0, y0, x1, y1)
    houses = shapely.union_all([shapely.box(b["x"] - 1, b["y"] - 7, b["x"] + b["w"] + 1, b["y"] + b["h"] + 1.5) for b in world["buildings"]
                                if x0 - 40 < b["x"] < x1 + 40 and y0 - 40 < b["y"] < y1 + 40])
    shapely.prepare(houses)
    fences = shapely.STRtree([LineString(b[1]) for b in world["barriers"]])
    lines = shapely.STRtree([LineString([l[:2], l[2:]]) for l in world.get("bays", [])] or [Point(0, 0)])
    stone = np.isin(land, [names.index("paving")])
    placed = [Point(t[1:3]) for t in things if t[0] == "waste_basket"]

    def put(x, y, apart):
        q = Point(round(x, 1), round(y, 1))
        i, j = int(q.y * 2), int((q.x + west) * 2)
        if not frame.contains(q) or left_out(q) or houses.contains(q) or not stone[i - 1:i + 2, j - 1:j + 2].all() \
                or asphalt[int(q.y) - 1:int(q.y) + 2, int(q.x + west) - 1:int(q.x + west) + 2].min() < 128 \
                or len(fences.query(q, "dwithin", 0.8)) or len(lines.query(q, "dwithin", 1.2)) \
                or any(q.distance(p) < apart for p in placed) \
                or any(abs(t[1] - q.x) < 1.6 and abs(t[2] - q.y) < 1.6 for t in things):
            return False
        placed.append(q)
        things.append(["waste_basket", q.x, q.y])
        return True

    every = plan()["bins"]
    for t in [t for t in things if t[0] == "bench"]:
        # Beside the bench and never in front of it: one that faces a side has its ends up and down.
        dx, dy = (0, 2.6) if len(t) > 3 else (2.4, 0)
        put(t[1] + dx, t[2] + dy, every["bench"]) or put(t[1] - dx, t[2] - dy, every["bench"])
    for a, b, c, d in plan()["squares"]:
        rim = shapely.box(a + 3, b + 3, c - 3, d - 3).exterior
        for along in np.arange(0, rim.length, every["square"]):
            q = rim.interpolate(along)
            put(q.x, q.y, every["square"] * 0.7)
    for park in used:
        rim = park.buffer(2.5).exterior
        any(put(q.x, q.y, every["lane"] * 0.5) for q in (rim.interpolate(along) for along in np.arange(0, rim.length, 2.0)))
    for g, p in features("segment"):
        if p["subtype"] != "road" or p["class"] not in widths or not frame.intersects(g):
            continue
        for line in getattr(g, "geoms", [g]):
            for side in (1, -1):
                kerb = line.parallel_offset(widths[p["class"]][1] / 2 + 1.3, "left" if side > 0 else "right")
                for part in getattr(kerb, "geoms", [kerb]):
                    for along in np.arange(every["lane"] / 2, part.length, every["lane"]):
                        q = part.interpolate(along)
                        put(q.x, q.y, every["lane"] * 0.8)


def tidy(world):
    """Clears what the plan clears and puts up what it adds."""
    things, barriers = world["things"], world["barriers"]
    for place in plan()["cleared"]:
        plot = Polygon(place["ring"])
        shapely.prepare(plot)
        kinds = place.get("kinds")
        things[:] = [t for t in things if (kinds and t[0] not in kinds) or not plot.contains(Point(t[1:3]))]
        if place.get("barriers"):
            barriers[:] = [b for b in barriers if not plot.intersects(LineString(b[1]))]
    hard = shapely.union_all([Polygon(ring) for ring in plan()["car_parks"]])
    things[:] = [t for t in things if t[0] in FIXED - {"tree", "blossom"} or t[0] == "car" or not hard.contains(Point(t[1:3]))]
    things += [list(t) for t in plan()["things"]]
    barriers += [[kind, line] for kind, line in plan()["barriers"]]
    gone = [Point(at) for at in plan()["pitches_out"]]
    world["pitches"] = [p for p in world["pitches"] if all(q.distance(Point(p[1:3])) > 12 for q in gone)]


def build(world, whole, names, widths, edge_field):
    """Changes the finished map: `whole` holds its rasters, `names` what covers the ground."""
    tidy(world)
    x = world["west"] + LEFT
    pave(world, whole["land"], names, whole["edges"][..., 1])
    used = park_cars(world, widths)
    # Asphalt for the car parks that had none: in the old town one parks on the paving where no row of bays fits.
    new = edge_field([(shapely.transform(g, lambda at: at - [LEFT, 0]), 0) for g in used])
    part = whole["edges"][:, x:x + new.shape[1], 1]
    part[:] = np.minimum(part, new)
    bins(world, whole["land"], names, whole["edges"][..., 1], widths, used)
    world["plazas"] = plan()["squares"]
    world["things"].sort(key=lambda t: (t[2], t[1]))
