"""The kindergarten with its garden and the parish hall beside it, see source/kindergarten.json."""

import json
from pathlib import Path

import shapely
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "kindergarten.json"


def read():
    return json.loads(SOURCE.read_text())


def yards():
    """What is paved, without the track for the trikes, which has a ground of its own."""
    plan = read()
    return [(shapely.Polygon(ring).difference(shapely.box(*plan["trikes"])), 0) for ring in plan["paved"]]


def cover(land, names):
    """Puts sand below the play equipment and the track into the yard; `land` has two pixels per metre."""
    plan = read()
    for name, boxes in (("sand", plan["sand"]), ("pitch", [shapely.box(*plan["trikes"]).buffer(1).bounds])):  # Its frayed edge lies below the slabs.
        for box in boxes:
            x0, y0, x1, y1 = (int(v * 2) for v in box)
            land[y0:y1, x0:x1] = names.index(name)


def build(world):
    """Gives the buildings their look and puts up the fence and what stands around them.

    Saved games name a house by its number, so nothing is added or removed there, and it all
    comes last, so that nothing else moves.
    """
    plan = read()
    buildings, things, barriers = world["buildings"], world["things"], world["barriers"]
    ground = shapely.union_all([shapely.box(*box) for box in plan["clear"]])
    for number, look in plan["buildings"].items():
        b = buildings[int(number)]
        for key in ("wing", "back", "solar", "doors"):
            b.pop(key, None)
        b.update(look)
    things[:] = [t for t in things if t[0] in plan["keep"] or not ground.contains(Point(t[1:3]))]
    things += plan["things"]
    things.sort(key=lambda t: (t[2], t[1]))
    left = []
    for kind, line in barriers:
        line = LineString(line)
        if not line.intersects(ground):
            left.append([kind, [list(p) for p in line.coords]])
            continue
        rest = line.difference(ground)
        left += [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords]] for part in getattr(rest, "geoms", [rest]) if part.length > 1]
    barriers[:] = left + plan["fences"]
    world["places"].append(plan["place"])
    world["bays"] += plan["bays"]
    x0, y0, x1, y1 = plan["trikes"]
    world["pitches"].append(["trikes", (x0 + x1) / 2, (y0 + y1) / 2, 1, 0, x1 - x0, y1 - y0])
