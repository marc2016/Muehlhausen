"""The hen house at the dairy farm with its run, see source/hens.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "hens.json"


def read():
    return json.loads(SOURCE.read_text())


def cover(land, names, slabs):
    """Lays the scratched ground of the run and the sand in which the hens bathe; `land` has two pixels per metre."""
    plan = read()
    img = Image.new("L", land.shape[::-1])
    d = ImageDraw.Draw(img)
    d.polygon([(x * 2 - 0.5, y * 2 - 0.5) for x, y in plan["run"]], fill=1)
    for x, y, a, b in plan["sand"]:
        d.ellipse([(x - a) * 2, (y - b) * 2, (x + a) * 2, (y + b) * 2], fill=2)
    run = np.array(img)
    land[run == 1] = names.index("soil")
    land[run == 2] = names.index("sand")
    # The terrace of the neighbours ends at the fence.
    x0, y0, x1, y1 = (int(v) for v in shapely.Polygon(plan["run"]).bounds)
    inside = run[y0 * 2:y1 * 2:2, x0 * 2:x1 * 2:2] > 0
    part = slabs[y0:y1, x0:x1]
    part[inside & (np.arange(y0, y1)[:, None] < 626)] = 255


def build(buildings, things, barriers):
    """Gives the house its look and puts up the run.

    Saved games name a house by its number, so nothing is added or removed there, and it all
    comes last, so that nothing else moves.
    """
    plan = read()
    run = shapely.Polygon(plan["run"])
    ground = shapely.union_all([shapely.box(*box) for box in plan["clear"]] + [run.buffer(0.7)])
    b = buildings[plan["number"]]
    for key in ("wing", "back", "door", "solar", "doors"):
        b.pop(key, None)
    b.update(form="halle", look="hens", run=plan["run"], grain=plan["grain"])
    things[:] = [t for t in things if t[0] in plan["keep"] or not ground.contains(Point(t[1:3]))]
    # The street lamp in front of the hatch goes a little further along the pavement.
    (lamp,) = [t for t in things if t[0] == "street_lamp" and t[1:3] == plan["lamp"][0]]
    lamp[1:3] = plan["lamp"][1]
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
    barriers[:] = left + [["mesh", line] for line in plan["fence"]]
