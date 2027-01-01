"""The industrial estate south of the village: its halls, yards and car parks.

The plan in source/estate.json was drawn by hand after the aerial images. It is laid over the
finished map, so that nothing else moves when it changes.
"""

import json
import random
from functools import lru_cache
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

BAY, DEEP = 3, 5  # metres
# So much room things take to each side and to the north, where a car or a plant must not be.
ROOM = {"trailer_w": (7.5, 4), "lorry": (8.5, 4), "trailer_s": (2, 14), "container": (6.5, 3.5)}
GROWN = ("tree", "spruce", "blossom", "willow", "bush", "hydrangea", "box", "planter", "flowerbed", "bins", "bins_two", "bins_three",
         "bin_shed", "gnome", "table", "car")
LOOSE = ("letterbox", "hydrant_sign", "cabinet", "street_lamp", "bench")


@lru_cache
def plan():
    return json.loads((Path(__file__).parent / "source" / "estate.json").read_text())


def paved(*kinds):
    return unary_union([Polygon(p) for kind, p in plan()["ground"] if kind in kinds])


def frame():
    x0, y0, x1, y1 = plan()["frame"]
    return np.s_[y0:y1, x0:x1]


def rebuild(buildings, places, taken):
    """Gives the halls their shape; new ones come last, as houses are known by their number."""
    for change in plan()["buildings"]:
        (b,) = [b for b in buildings if [b["x"], b["y"]] == change["at"]]
        taken[b["y"]:b["y"] + b["h"], b["x"]:b["x"] + b["w"]] = False
        change.setdefault("look", "hall")
        for key in ("solar", "doors", "door", "wing", "back"):
            b.pop(key, None)
        b.update({k: v for k, v in change.items() if k != "at" and v is not None}, form="halle")
    new = [{"form": "halle", "wall": "grau", "roof": "hell", "shape": "flat", "ridge": "side", "look": "hall"} | b for b in plan()["new"]]
    buildings += new
    for b in halls(buildings):
        taken[b["y"]:b["y"] + b["h"], b["x"]:b["x"] + b["w"]] = True
    for p in places:
        if p["name"] == "Stadtwerke Unna GmbH":
            p.update(x=145, y=1571)


def halls(buildings):
    return [b for b in buildings if b.get("look") in ("hall", "rotunda", "tank")]


def room_of(t):
    return next((room for kind, room in ROOM.items() if t[0].startswith(kind)), (3.2, 3))


def furnish(buildings, things, barriers, lanes, pavement, water):
    """Cars in their bays, goods in the yards and fences around them; returns the lines of the bays."""
    p = plan()
    x0, y0, x1, y1 = p["frame"]
    hard = unary_union([paved("asphalt", "paving", "concrete", "gravel"), lanes])
    # A tree south of a hall hides its front, one north of it stands in its picture.
    homes = unary_union([shapely.box(b["x"] - 2, b["y"] - 3.5, b["x"] + b["w"] + 2, b["y"] + b["h"] + 7.5) for b in halls(buildings)])
    fences = [LineString(line) for line in p["mesh"] + p["hedge"]]
    bare = unary_union([hard.buffer(1.2), homes, *[f.buffer(1.5) for f in fences]])
    yards = paved("asphalt", "concrete", "gravel")

    def goes(t):
        if not (x0 <= t[1] < x1 and y0 <= t[2] < y1):
            return False
        at = Point(t[1], t[2])
        return t[0] == "car" or t[0] in GROWN and bare.contains(at) or t[0] in LOOSE and (yards.contains(at) or homes.contains(at))

    things[:] = [t for t in things if not goes(t)]
    placed = [list(t) for t in p["things"]]
    boxes = [shapely.box(t[1] - a, t[2] - b, t[1] + a, t[2] + 1) for t in placed for a, b in [room_of(t)]]
    full = unary_union([*boxes, *[shapely.box(b["x"], b["y"] - 2, b["x"] + b["w"], b["y"] + b["h"]) for b in halls(buildings)]])
    lines, cars = [], []
    for x, y, n, share in p["bays"]:
        luck = random.Random(f"bays {x} {y}")
        free = []
        for i in range(n):
            left = x + i * BAY
            bay = shapely.box(left + 0.1, y - DEEP, left + BAY - 0.1, y)
            free.append(not bay.intersects(lanes) and not bay.intersects(full))
            if luck.random() < share and free[-1]:
                cars.append(["car", round(left + BAY / 2, 2), round(y - 0.3 - 0.1 * luck.randrange(5), 2)])
        for i in range(n + 1):
            if any(free[max(0, i - 1):i + 1]):
                at = round(x + i * BAY, 2)
                lines.append([at, y - DEEP, at, y])
    plants = []
    for kind, ax, ay, bx, by, n in p["rows"]:
        luck = random.Random(f"row {kind} {ax} {ay}")
        for i in range(n):
            s = i / max(1, n - 1)
            x, y = ax + (bx - ax) * s + luck.uniform(-0.8, 0.8), ay + (by - ay) * s + luck.uniform(-0.6, 0.6)
            q = Point(x, y)
            if not hard.buffer(1).contains(q) and not water[int(y), int(x)] and not pavement[int(y), int(x)]:
                plants.append([kind, round(x, 2), round(y, 2)])
    near = [Point(t[1], t[2]) for t in plants]
    things[:] = [t for t in things if t[0] not in GROWN or not (x0 <= t[1] < x1 and y0 <= t[2] < y1) or all(q.distance(Point(t[1], t[2])) > 3 for q in near)]
    things += placed + cars + plants
    things.sort(key=lambda t: (t[2], t[1]))
    roads = lanes.buffer(0.8)
    for kind in ("mesh", "hedge"):
        for line in p[kind]:
            left = LineString(line).difference(roads)
            for part in getattr(left, "geoms", [left]):
                if part.length > 2:
                    n = max(1, round(part.length / 1.5))
                    at = [part.interpolate(i / n, normalized=True) for i in range(n + 1)]
                    barriers.append([kind, [[round(q.x, 1), round(q.y, 1)] for q in at]])
    return lines

