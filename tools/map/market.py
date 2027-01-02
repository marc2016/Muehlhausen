"""The supermarket at the Ostring in Unna with the car park on its roof, see source/town/market.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "town" / "market.json"
LEFT = -2720  # The ground is laid in a strip of the map that begins here.
WIDE, DEEP = 4.6, 5.5  # A parking bay in metres


def read():
    return json.loads(SOURCE.read_text())


def box(b):
    return shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"])


def dress(piece):
    """What a piece looks like: one of the market's own pictures, or a house with a red roof."""
    if "market" in piece:
        out = {"form": "halle", "roof": "hell", "wall": "creme", "floors": 1, "shape": "flat", "ridge": "side", "look": "market", "market": piece["market"]}
        return out | {k: piece[k] for k in ("door", "shop") if k in piece}
    return {"form": "haus", "roof": "rot", "wall": "creme", "shape": "gabled"} | piece["red"]


def build(world):
    """Gives the market its plan and its look. Every house of the map keeps its number."""
    plan = read()
    buildings, barriers = world["buildings"], world["barriers"]
    pieces = [next(b for b in buildings if box(b).contains(Point(p["in"]))) for p in plan["buildings"]]
    for b, piece in zip(pieces, plan["buildings"]):
        b.clear()
        b.update({k: piece[k] for k in "xywh"} | dress(piece))
    hard = shapely.union_all([shapely.box(*c) for c in plan["clear"]])
    world["things"] = [t for t in world["things"] if t[0] in plan["keep"] or not hard.contains(Point(t[1:3]))] + plan["things"]
    for row in plan["bays"]:
        x, y = row["x"], row["y"]
        world["bays"] += [[round(x + i * WIDE, 1), y, round(x + i * WIDE, 1), y + DEEP] for i in range(row["n"] + 1)]
        world["things"] += [["car", round(x + (i + 0.5) * WIDE, 2), round(y + DEEP - 0.4, 2)] for i in row["cars"]]
    world["things"].sort(key=lambda t: (t[2], t[1]))
    left = []
    for kind, line, *more in barriers:
        rest = LineString(line).difference(hard)
        if rest.length == LineString(line).length:
            left.append([kind, line, *more])
        else:
            left += [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords], *more] for part in getattr(rest, "geoms", [rest]) if part.length > 1]
    barriers[:] = left


def pave(edges, slabs, west, edge_field):
    """Lays the yards and the pavement. The rasters begin `west` metres left of the origin."""
    plan = read()
    x = west + LEFT
    paved = shapely.union_all([shapely.Polygon(ring) for ring in plan["paved"]])
    asphalt = shapely.union_all([shapely.Polygon(ring) for ring in plan["asphalt"]]) - paved
    field = lambda area: edge_field([(shapely.transform(area, lambda at: at - [LEFT, 0]), 0)])
    yard, walk = field(asphalt), field(paved)
    roads, stones = edges[:, x:, 1], slabs[:, x:]
    roads, stones = roads[:, :yard.shape[1]], stones[:, :yard.shape[1]]
    # What the yards had before ends at the pavement too; 128 is the edge, and more lies outside.
    roads[:] = np.minimum(np.maximum(roads, np.minimum(256 - walk.astype(int), 255)), yard)
    stones[:] = np.minimum(stones, walk)
