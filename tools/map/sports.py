"""The sports ground with its fence, changing rooms and clubhouse, see source/sports.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "sports.json"


def read():
    return json.loads(SOURCE.read_text())


def pave(land, names):
    """Paves the yard between the clubhouse and the changing rooms; `land` has two pixels per metre."""
    img = Image.new("1", land.shape[::-1])
    ImageDraw.Draw(img).polygon([(x * 2 - 0.5, y * 2 - 0.5) for x, y in read()["paving"]], fill=1)
    land[np.array(img)] = names.index("paving")


def build(buildings, things, barriers):
    """Gives the buildings their use and puts up the fence.

    Saved games name a house by its number, so the entrance of the changing rooms comes after all
    others, and nothing else moves.
    """
    plan = read()
    for number, look in plan["buildings"].items():
        b = buildings[int(number)]
        x, y = look.pop("at")
        if (b["x"], b["y"]) != (x, y):
            raise ValueError(f"Building {number} is not the one at {x}, {y}")
        for key in ("doors", "door"):
            b.pop(key, None)
        b.update(look)
    buildings.append(plan["annexe"])
    lines = [LineString(line) for line in plan["fence"]]
    ground = shapely.union_all([shapely.box(*box) for box in plan["clear"]] + [line.buffer(1) for line in lines])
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
    barriers[:] = left + [["sports_fence", line] for line in plan["fence"]]
