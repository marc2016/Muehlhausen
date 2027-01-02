"""The shopping centre of Unna with its car park, see source/town/mall.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "town" / "mall.json"
LEFT = -2720  # The ground is laid in a strip of the map that begins here.


def read():
    return json.loads(SOURCE.read_text())


def box(b):
    return shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"])


def build(world):
    """Gives the centre its plan and its look, and puts up what stands around it.

    Saved games name a house by its number. So the pieces that the map data know keep theirs, and the ramp
    comes after all others.
    """
    plan = read()
    buildings, things, barriers = world["buildings"], world["things"], world["barriers"]
    form = {"form": "halle", "roof": "hell", "wall": "rot", "floors": 3, "shape": "flat", "ridge": "side", "look": "mall"}
    pieces = [next(b for b in buildings if box(b).contains(Point(p["in"]))) for p in plan["buildings"]]
    for b, piece in zip(pieces, plan["buildings"]):
        b.clear()
        b.update({k: piece[k] for k in "xywh"} | form | {"mall": piece["mall"]})
    buildings.append({k: plan["ramp"][k] for k in "xywh"} | form | {"mall": plan["ramp"]["mall"]})
    hard = shapely.union_all([shapely.Polygon(plan["asphalt"]), shapely.Polygon(plan["paved"])] + [shapely.box(*b) for b in plan["clear"]])
    things[:] = [t for t in things if t[0] in plan["keep"] or not hard.contains(Point(t[1:3]))] + plan["things"]
    things.sort(key=lambda t: (t[2], t[1]))
    solid = shapely.union_all([box(b).buffer(0.5) for b in (*pieces, buildings[-1])])
    left = []
    for kind, line in barriers:
        line = LineString(line)
        if kind == "low_wall" and line.intersects(shapely.Polygon(plan["paved"])):  # Scraps of the steps there
            continue
        if not line.intersects(solid):
            left.append([kind, [list(p) for p in line.coords]])
            continue
        rest = line.difference(solid)
        left += [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords]] for part in getattr(rest, "geoms", [rest]) if part.length > 1]
    barriers[:] = left
    world["places"] = sorted(world["places"] + [plan["place"]], key=lambda p: p["name"])


def pave(edges, slabs, west, edge_field):
    """Lays the yard and the square. The rasters begin `west` metres left of the origin."""
    plan = read()

    def shape(name):
        return shapely.transform(shapely.Polygon(plan[name]), lambda at: at - [LEFT, 0])

    x = west + LEFT
    for raster, ground in ((edges[:, x:, 1], shape("asphalt").difference(shape("island")).union(shape("apron"))), (slabs[:, x:], shape("paved"))):
        new = edge_field([(ground, 0)])
        part = raster[:, :new.shape[1]]
        part[:] = np.minimum(part, new)
