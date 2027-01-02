"""The bus station beside the railway station of Unna, see source/town/bus_station.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "town" / "bus_station.json"


def read():
    return json.loads(SOURCE.read_text())


def slabs():
    """What is laid with slabs: the platform between the two ways of the buses."""
    return [(shapely.Polygon(read()["platform"]), 0)]


def pave(land, names, left):
    """Lays paving and concrete instead of grass; `land` has two pixels per metre and begins `left` metres west of the origin."""
    plan = read()
    img = Image.new("L", land.shape[::-1])
    d = ImageDraw.Draw(img)
    for fill, name in enumerate(("paved", "yard"), 1):
        d.polygon([((x + left) * 2 - 0.5, y * 2 - 0.5) for x, y in plan[name]], fill=fill)
    ground = np.array(img)
    land[ground == 1] = names.index("paving")
    land[ground == 2] = names.index("concrete")


def build(world):
    """Clears the ground and puts up the roof in slices, so that people can walk in front of it and behind it."""
    plan = read()
    ground = shapely.union_all([shapely.Polygon(plan[name]) for name in ("platform", "paved", "yard")])
    world["things"][:] = [t for t in world["things"] if t[0] in plan["keep"] or not ground.contains(Point(t[1:3]))] + plan["things"]
    world["things"].sort(key=lambda t: (t[2], t[1]))
    # The fence of the railway stays: it runs along the rim of the yard.
    world["barriers"][:] = [b for b in world["barriers"] if b[0] == "station_fence" or not LineString(b[1]).intersects(ground)]
