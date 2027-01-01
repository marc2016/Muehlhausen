"""The fire station with its paved yard, see source/firehouse.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "firehouse.json"


def read():
    return json.loads(SOURCE.read_text())


def yard():
    return shapely.Polygon(read()["yard"])


def without_drive(streets):
    """The streets without the drive that OpenStreetMap has on the yard."""
    bare = shapely.box(*read()["bare"])
    left = [(g.difference(bare), half) for g, half in streets if g.distance(bare) < 20]
    return [(g, half) for g, half in left if not g.is_empty]


def pave(land, names, slabs):
    """Lays the yard, and the floor of the garage, which is seen through its gate; `land` has two pixels per metre."""
    plan = read()
    x0, y0, x1, y1 = plan["bare"]
    slabs[y0:y1, x0:x1] = 255
    img = Image.new("1", land.shape[::-1])
    d = ImageDraw.Draw(img)
    d.polygon([(x * 2 - 0.5, y * 2 - 0.5) for x, y in plan["yard"]], fill=1)
    left, top, right, bottom = plan["garage"]
    d.rectangle((left * 2, top * 2, right * 2 - 1, bottom * 2 - 1), fill=1)
    land[np.array(img)] = names.index("forecourt")


def build(buildings, things, barriers):
    """Gives the station its look and puts up what stands around the yard.

    Saved games name a house by its number, so nothing is added or removed there, and it all
    comes last, so that nothing else moves.
    """
    plan = read()
    ground = shapely.union_all([shapely.box(*box) for box in plan["clear"]] + [yard()])
    look = dict(plan["building"])
    b = buildings[look.pop("number")]
    for key in ("wing", "back", "solar", "doors"):
        b.pop(key, None)
    b.update(look="fire", **look)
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
