"""The playgrounds at the Mühlpfad and at the Dreishofstraße, see source/playground.json."""

import json
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import Point

SOURCE = Path(__file__).parent / "source" / "playground.json"


def read():
    return json.loads(SOURCE.read_text())["grounds"]


def cover(land, names, west):
    """Lays a lawn with sand below what one can fall off. `land` has two pixels per metre and begins `west` metres left of zero."""
    def inside(rings):
        img = Image.new("1", land.shape[::-1])
        for ring in rings:
            ImageDraw.Draw(img).polygon([((x + west) * 2 - 0.5, y * 2 - 0.5) for x, y in ring], fill=1)
        return np.array(img)

    sand = names.index("sand")
    plots = [np.array(shapely.Polygon(ground["plot"]).buffer(5).exterior.coords) for ground in read()]
    land[inside(plots) & (land == sand)] = names.index("grass")
    land[inside(ring for ground in read() for ring in ground["sand"])] = sand


def build(things, barriers, places):
    """Clears the plots and puts up the playgrounds. Comes last, so that nothing else moves."""
    for ground in read():
        plot = shapely.Polygon(ground["plot"])
        things[:] = [t for t in things if not plot.contains(Point(t[1:3]))] + ground["things"]
        barriers += ground["fences"]
        places.append(ground["place"])
    things.sort(key=lambda t: (t[2], t[1]))
