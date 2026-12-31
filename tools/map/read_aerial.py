"""Read roof colours, fields and trees from the aerial images of North Rhine-Westphalia.

    python3 tools/map/read_aerial.py <folder with nw.jpg, no.jpg, sw.jpg and so.jpg>

The images are not in the repository, only what is read from them: source/aerial.json and
source/fields.png. Solar panels and pools were found by eye, see source/aerial_by_eye.json.
Needs pyproj and scipy besides requirements.txt.
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage

from area import HEIGHT, M_LAT, M_LON, NORTH, WEST, WIDTH
from build_map import CROPS, HERE, load, polygons, raster, seeded

# The four images together, in metres of EPSG:25832.
LEFT, RIGHT, BOTTOM, TOP = 411660, 413100, 5710180, 5711750
SCALE = 2.5  # pixels per metre after the images are laid on the map


def aerial(folder):
    """The images as one picture in the coordinates of the map."""
    whole = np.vstack([np.hstack([np.asarray(Image.open(Path(folder) / f"{v}{h}.jpg").convert("RGB")) for h in "wo"]) for v in "ns"])
    h, w = whole.shape[:2]
    y, x = (np.mgrid[0:int(HEIGHT * SCALE), 0:int(WIDTH * SCALE)] + 0.5) / SCALE
    east, north = Transformer.from_crs(4326, 25832, always_xy=True).transform(WEST + x / M_LON, NORTH - y / M_LAT)
    i = np.clip((east - LEFT) / (RIGHT - LEFT) * w, 0, w - 1).astype(int)
    j = np.clip((TOP - north) / (TOP - BOTTOM) * h, 0, h - 1).astype(int)
    return whole[j, i].astype(np.float32)


def roof_colour(pixels):
    """The colour of the sunny part of a roof, as a name from TILES in houses.js."""
    light = pixels.mean(1)
    if (light > 55).sum() < 8:
        return "anthrazit"
    lit = pixels[light >= max(np.percentile(light, 50), 55)]
    r, g, b = np.median(lit, 0)
    warm = (pixels[:, 0] - pixels[:, 2]) / np.maximum(pixels[:, 0], 1)
    if g > r + 15 and g > b + 5:
        return "gruen"
    if ((warm > 0.28) & (light > 60)).mean() > 0.22:
        return "rot"
    if (r - b) / r > 0.12:
        return "braun"
    bright = np.percentile(light, 75)
    return "hell" if bright > 188 else "grau" if bright > 142 else "anthrazit"


def roofs(picture):
    out = {}
    for geometry, p in load("building"):
        shape = polygons(geometry)[0].buffer(-0.5) if polygons(geometry) else None
        if shape is None or shape.is_empty:
            continue
        x0, y0, x1, y1 = [int(v * SCALE) for v in shape.bounds]
        if x0 < 0 or y0 < 0 or x1 >= WIDTH * SCALE - 1 or y1 >= HEIGHT * SCALE - 1:
            continue
        mask = Image.new("1", (x1 - x0 + 1, y1 - y0 + 1))
        for part in polygons(shape):
            ImageDraw.Draw(mask).polygon([(x * SCALE - x0, y * SCALE - y0) for x, y in part.exterior.coords], fill=1)
        pixels = picture[y0:y1 + 1, x0:x1 + 1][np.array(mask)]
        if len(pixels) >= 20:
            out[p["osm"].split("@")[0]] = roof_colour(pixels)
    return out


def fields(picture):
    """What grows where, one pixel for two metres. The images are from early spring: what is
    green then is corn that is ripe in summer, and bare soil gets maize, beet or nothing."""
    small = picture[::5, ::5]
    green = ndimage.gaussian_filter(small[..., 1] - small[..., 0], 3) > 4
    green = ndimage.median_filter(green, 9)
    out = np.zeros(green.shape, np.uint8)
    for value in (True, False):
        parts, n = ndimage.label(green == value)
        size = ndimage.sum(np.ones_like(parts), parts, range(1, n + 1))
        for i, s in enumerate(size, 1):
            if s * 4 < 6000:
                green[parts == i] = not value
    out[green] = CROPS.index("wheat")
    # Bare fields that touch are told apart by the parcels of OpenStreetMap.
    for geometry, p in load("land_use"):
        if p["class"] == "farmland":
            crop = seeded("bare", p["osm"].split("@")[0]).choice(("maize", "beet", "furrow"))
            cells = raster(geometry)[::2, ::2]
            out[cells & ~green] = CROPS.index(crop)
    return out


def trees(picture):
    """Dark, rough spots outside the woods: [x, y, needles or leaves]."""
    light = picture.mean(2)
    mean = ndimage.gaussian_filter(light, 4)
    rough = np.sqrt(np.maximum(ndimage.gaussian_filter(light * light, 4) - mean * mean, 0))
    r, g, b = (ndimage.gaussian_filter(picture[..., i], 3) for i in range(3))
    score = rough - np.maximum(0, mean - 85) * 0.6
    score[(g - r > 13) & (mean > 58)] = -99  # Lawn, corn and their tracks; bare trees are grey.
    gardens = np.zeros((HEIGHT, WIDTH), bool)
    for geometry, p in load("land_use"):
        if p["class"] in ("residential", "farmyard", "industrial", "school"):
            gardens |= raster(geometry)
    free = np.ones((HEIGHT, WIDTH), bool)
    for geometry, p in load("building"):  # Shadows fall to the north.
        free &= ~raster(geometry.buffer(2.5))
        x0, y0, x1, y1 = geometry.bounds
        free[max(0, int(y0) - 8):max(0, int(y1)), max(0, int(x0) - 3):max(0, int(x1) + 2)] = False
    for geometry, p in load("land_use"):
        if p["class"] == "farmland":
            free &= ~raster(geometry.buffer(-7))
    at = (np.arange(HEIGHT) * SCALE).astype(int), (np.arange(WIDTH) * SCALE).astype(int)
    grid = np.where(free, score[np.ix_(*at)], -99)
    out = []
    while True:
        y, x = np.unravel_index(np.argmax(grid), grid.shape)
        if grid[y, x] < 14:
            return out
        room = 9 if gardens[y, x] else 6  # Between houses much else is dark and rough.
        if gardens[y, x] and grid[y, x] < 19:
            grid[y, x] = -99
            continue
        j, i = int(y * SCALE), int(x * SCALE)
        out.append([int(x), int(y), int(g[j, i] > r[j, i] + 6 and mean[j, i] < 75)])
        yy, xx = np.ogrid[max(0, y - room):min(HEIGHT, y + room + 1), max(0, x - room):min(WIDTH, x + room + 1)]
        grid[max(0, y - room):y + room + 1, max(0, x - room):x + room + 1][(yy - y) ** 2 + (xx - x) ** 2 <= room * room] = -99


if __name__ == "__main__":
    picture = aerial(sys.argv[1])
    data = {"roofs": dict(sorted(roofs(picture).items())), "trees": sorted(trees(picture))}
    (HERE / "source" / "aerial.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    Image.fromarray(fields(picture)).save(HERE / "source" / "fields.png", optimize=True)
    from collections import Counter
    print("roofs:", dict(Counter(data["roofs"].values())), "trees:", len(data["trees"]))
