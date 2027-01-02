"""The old town of Unna: what differs there from a village.

Inside the old wall the ground is paved, houses stand in rows wall to wall, and there are no front
gardens. The buildings of a block meet at every angle; upright ones of the same size would overlap, so
each looks for the nearest place where it fits, and gives up a little of its size if there is none.
"""

import json
import math
from functools import lru_cache
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw

from area_town import BEFORE

SOURCE = Path(__file__).parent / "source" / "town" / "town.json"
FAR = 9  # So many metres a house moves at most.
BEHIND = 4  # A house of two or three storeys hides so many metres of what lies north of it.


@lru_cache
def plan():
    return json.loads(SOURCE.read_text())


def moved(line):
    return [[x + BEFORE, y] for x, y in line]


@lru_cache
def wall():
    """The area inside the old wall, in metres of this part."""
    ring = shapely.Polygon(moved(plan()["wall"]))
    shapely.prepare(ring)
    return ring


def pave(land, names, left):
    """Lays the paving that the data lack; `land` is that of the whole map, two pixels per metre, which begins `left` metres west of the origin."""
    img = Image.new("1", land.shape[::-1])
    for ring in plan()["paving"]:
        ImageDraw.Draw(img).polygon([((x + left) * 2 - 0.5, y * 2 - 0.5) for x, y in ring], fill=1)
    land[np.array(img)] = names.index("paving")


def number(p):
    return p["osm"].split("@")[0]


def corrected(p):
    """A street with the name and the class that the plan gives it."""
    roads = plan()["roads"]
    if number(p) in roads["names"]:
        p = {**p, "name": roads["names"][number(p)]}
    return {**p, "class": roads["class"].get(number(p), p["class"])} if p["subtype"] == "road" else p


def one_ways(roads, points):
    """Streets that are driven in one direction only, from their first point to their last, in metres of this part."""
    wanted = set(plan()["roads"]["one_ways"])
    found = [(number(p), points(line)) for g, p in roads if p.get("osm") and number(p) in wanted
             for line in getattr(g, "geoms", [g])]
    assert {osm for osm, _ in found} == wanted, "a one-way street of the plan is not on the map"
    return [line for _, line in found]


def stops(features):
    """The bus stops with the names of the plan, and without those that it leaves out."""
    names, out = plan()["bus_stops"]["names"], [shapely.Point(x + BEFORE, y) for x, y in plan()["bus_stops"]["left_out"]]
    return [(g, {**p, "name": names.get(p.get("name"), p.get("name"))} if p["class"] == "bus_stop" else p)
            for g, p in features if p["class"] != "bus_stop" or all(g.distance(q) > 6 for q in out)]


def size(polygon):
    """Width and depth of a building that is turned upright by less than 45 degrees."""
    ring = list(polygon.minimum_rotated_rectangle.exterior.coords)
    a, b = math.dist(ring[0], ring[1]), math.dist(ring[1], ring[2])
    turn = math.degrees(math.atan2(ring[1][1] - ring[0][1], ring[1][0] - ring[0][0])) % 180
    w, h = (a, b) if turn < 45 or turn >= 135 else (b, a)
    # A house with a yard in an L keeps its area, not its outline.
    less = math.sqrt(polygon.area / (a * b))
    return w * less, h * less


def landmarks(source):
    """Takes the well-known buildings out of the list: returns them with their plans, and the others."""
    marks, rest = {m["osm"]: m for m in plan()["landmarks"]}, []
    found = {None: shapely.Point(0, 0)}
    for g, p in source:
        osm = p["osm"].split("@")[0]
        if osm in marks:
            found[osm] = g.centroid
        else:
            rest.append((g, p))
    out = []
    for osm, mark in marks.items():
        if osm in found:
            x, y = [mark["at"][0] + BEFORE, mark["at"][1]] if "at" in mark else found[osm].coords[0]
            w, h = mark["size"]
            out.append((shapely.box(x - w / 2, y - h / 2, x + w / 2, y + h / 2), {"osm": osm or "-", "name": mark["name"], "mark": mark}))
    return out, rest


def summed(mask):
    return np.pad(mask, ((1, 0), (1, 0))).astype(np.int64).cumsum(0).cumsum(1)


def rows(houses, shut, streets):
    """Places the buildings as [x, y, mask, properties]; `shut` is where none may stand, `streets` what none should hide.

    Returns them and the number of those without room.
    """
    height, width = shut.shape
    hidden = np.zeros_like(streets)
    for d in range(1, BEHIND + 1):
        hidden[d:] |= streets[:-d]
    hidden &= ~streets
    full, out, lost = shut.copy(), [], 0
    steps = np.array(sorted(((dx, dy) for dx in range(-FAR, FAR + 1) for dy in range(-FAR, FAR + 1)), key=lambda s: math.hypot(*s)))
    far = np.hypot(steps[:, 0], steps[:, 1])
    paved = shapely.STRtree([shapely.Point(x + 0.5, y + 0.5) for y, x in zip(*np.nonzero(streets))][::3])

    def first(house):
        g, _ = house
        return -min(4, int(g.area / 40)), paved.query_nearest(g.centroid, return_distance=True)[1][0] // 6, -g.area

    for g, p in sorted(houses, key=first):
        w, h = size(g)
        x, y = g.centroid.x, g.centroid.y
        reach = FAR + int(max(w, h)) + 6
        x0, y0 = max(0, int(x) - reach), max(0, int(y) - reach)
        box = np.s_[y0:min(height, int(y) + reach), x0:min(width, int(x) + reach)]
        closed, behind = summed(full[box]), summed(hidden[box])
        best = None
        for less_w in (1, 0.9, 0.8, 0.7, 0.6):
            for less_h in (1, 0.9, 0.8, 0.7, 0.6, 0.5):
                a, b = max(3, round(w * less_w)), max(4, round(h * less_h))
                if g.area > 60 and (a < 6 or b < 6):
                    continue
                left, top = np.round(x - a / 2 + steps[:, 0] - x0).astype(int), np.round(y - b / 2 + steps[:, 1] - y0).astype(int)
                good = (left >= 0) & (top >= 0) & (left + a < closed.shape[1]) & (top + b < closed.shape[0])

                def count(field, rows_):
                    l, t = np.clip(left, 0, closed.shape[1] - 1 - a), np.clip(top, 0, closed.shape[0] - 1 - b)
                    return field[t + rows_, l + a] - field[t, l + a] - field[t + rows_, l] + field[t, l]

                cost = far + (1 - less_w) * 11 + (1 - less_h) * 9 + count(behind, min(BEHIND, b)) / a * 1.2
                cost[~good | (count(closed, b) > 0)] = np.inf
                k = int(cost.argmin())
                if np.isfinite(cost[k]) and (best is None or cost[k] < best[0]):
                    best = float(cost[k]), int(left[k]) + x0, int(top[k]) + y0, a, b
        if best is None:
            lost += 1
            continue
        _, left, top, a, b = best
        full[top:top + b, left:left + a] = True
        out.append((left, top, np.ones((b, a), bool), p))
    return out, lost


def yard(things, land, names, left):
    """Keeps the yard of the ambulance station free and leads a drive to the street; `land` begins `left` metres west of the origin."""
    clear, drive = (shapely.Polygon(plan()["yard"][name]) for name in ("clear", "drive"))
    free = shapely.union_all([clear, drive.buffer(1)])
    things[:] = [t for t in things if not free.contains(shapely.Point(t[1], t[2]))]
    x0, y0, x1, y1 = (int(v) for v in drive.bounds)
    for y in range(y0 * 2, y1 * 2 + 2):
        for x in range(x0 * 2, x1 * 2 + 2):
            if drive.contains(shapely.Point(x / 2 + 0.25, y / 2 + 0.25)):
                land[y, x + left * 2] = names.index("paving")
