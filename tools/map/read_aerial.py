"""Read roof colours, fields and trees from the aerial images of North Rhine-Westphalia.

    python3 tools/map/read_aerial.py <folder with nw.jpg, no.jpg, sw.jpg, so.jpg, tal-w.jpg and tal-o.jpg>
    python3 tools/map/read_aerial.py west <folder with the images of TILES>   # the part with Uelzen
    python3 tools/map/read_aerial.py town <folder with the images of TILES>   # the part with Unna

The images are not in the repository, only what is read from them: source/aerial.json and
source/fields.png. Solar panels and pools were found by eye, see source/aerial_by_eye.json.
Needs pyproj and scipy besides requirements.txt.
"""

import importlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage
from shapely import affinity

if WESTERN := sys.argv[1:2] in (["west"], ["town"]):
    sys.modules["area"] = importlib.import_module(f"area_{sys.argv[1]}")
    del sys.argv[1]

from area import HEIGHT, M_LAT, M_LON, NORTH, SOURCE, VILLAGE, WEST, WIDTH
from build_map import CROPS, HERE, load, polygons, raster, seeded

# The images in rows from north to south, with their edges in metres of EPSG:25832.
LEFT, RIGHT = 411660, 413100
VILLAGE_ROWS = [(("nw", "no"), 5711750, 5710965), (("sw", "so"), 5710965, 5710180)]
VALLEY_ROWS = [(("tal-w", "tal-o"), 5710180, 5709130)]
# The images of the parts in the west: their western, southern, eastern and northern edge.
TILES = {
    "unna-25": (410060, 5712050, 410860, 5712780), "unna-26": (410860, 5712050, 411660, 5712780),
    "unna-35": (410060, 5711320, 410860, 5712050), "unna-36": (410860, 5711320, 411660, 5712050),
    "unna-45": (410060, 5710590, 410860, 5711320), "unna-46": (410860, 5710590, 411660, 5711320),
    "unna-55": (410060, 5709860, 410860, 5710590), "unna-56": (410860, 5709860, 411660, 5710590),
    "unna-65": (410060, 5709130, 410860, 5709860), "unna-66": (410860, 5709130, 411660, 5709860),
    "nw": (411660, 5710965, 412380, 5711750), "sw": (411660, 5710180, 412380, 5710965),
    "tal-w1": (411660, 5709655, 412380, 5710180), "tal-w2": (411660, 5709130, 412380, 5709655),
}
# Those of the town
TILES |= {
    "unna-11": (406860, 5712780, 407660, 5713510), "unna-12": (407660, 5712780, 408460, 5713510),
    "unna-13": (408460, 5712780, 409260, 5713510), "unna-14": (409260, 5712780, 410060, 5713510),
    "unna-21": (406860, 5712050, 407660, 5712780), "unna-22": (407660, 5712050, 408460, 5712780),
    "unna-23": (408460, 5712050, 409260, 5712780), "unna-24": (409260, 5712050, 410060, 5712780),
    "unna-31": (406860, 5711320, 407660, 5712050), "unna-32": (407660, 5711320, 408460, 5712050),
    "unna-33": (408460, 5711320, 409260, 5712050), "unna-34": (409260, 5711320, 410060, 5712050),
    "unna-41": (406860, 5710590, 407660, 5711320), "unna-42": (407660, 5710590, 408460, 5711320),
    "unna-43": (408460, 5710590, 409260, 5711320), "unna-44": (409260, 5710590, 410060, 5711320),
    "unna-51": (406860, 5709860, 407660, 5710590), "unna-52": (407660, 5709860, 408460, 5710590),
    "unna-53": (408460, 5709860, 409260, 5710590), "unna-54": (409260, 5709860, 410060, 5710590),
    "unna-61": (406860, 5709130, 407660, 5709860), "unna-62": (407660, 5709130, 408460, 5709860),
    "unna-63": (408460, 5709130, 409260, 5709860), "unna-64": (409260, 5709130, 410060, 5709860),
    "unna-71": (406860, 5708400, 407660, 5709130), "unna-72": (407660, 5708400, 408460, 5709130),
    "unna-73": (408460, 5708400, 409260, 5709130), "unna-74": (409260, 5708400, 410060, 5709130),
}
SCALE = 2.5  # pixels per metre after the images are laid on the map


def aerial(folder, rows, start, end):
    """The images as one picture in the coordinates of the map, from one y to another."""
    y, x = (np.mgrid[int(start * SCALE):int(end * SCALE), 0:int(WIDTH * SCALE)] + 0.5) / SCALE
    east, north = Transformer.from_crs(4326, 25832, always_xy=True).transform(WEST + x / M_LON, NORTH - y / M_LAT)
    out = np.zeros((*y.shape, 3), np.float32)
    for names, top, bottom in rows:
        row = np.hstack([np.asarray(Image.open(Path(folder) / f"{name}.jpg").convert("RGB")) for name in names])
        h, w = row.shape[:2]
        here = np.ones(y.shape, bool)  # The outermost pixels go on to the edge of the map.
        if names != rows[0][0]:
            here &= north <= top
        if names != rows[-1][0]:
            here &= north > bottom
        i = np.clip((east[here] - LEFT) / (RIGHT - LEFT) * w, 0, w - 1).astype(int)
        j = np.clip((top - north[here]) / (top - bottom) * h, 0, h - 1).astype(int)
        out[here] = row[j, i]
    return out


def western(folder):
    """The images of the west as one picture in the coordinates of its map."""
    y, x = (np.mgrid[0:int(HEIGHT * SCALE), 0:int(WIDTH * SCALE)] + 0.5) / SCALE
    east, north = Transformer.from_crs(4326, 25832, always_xy=True).transform(WEST + x / M_LON, NORTH - y / M_LAT)
    out = np.zeros((*y.shape, 3), np.float32)
    for name, (left, bottom, right, top) in TILES.items():
        here = (east >= left) & (east < right) & (north > bottom) & (north <= top)
        if here.any():
            tile = np.asarray(Image.open(Path(folder) / f"{name}.jpg").convert("RGB"))
            h, w = tile.shape[:2]
            i = np.clip((east[here] - left) / (right - left) * w, 0, w - 1).astype(int)
            j = np.clip((top - north[here]) / (top - bottom) * h, 0, h - 1).astype(int)
            out[here] = tile[j, i]
    return out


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


def roofs(picture, start, end):
    out = {}
    for geometry, p in load("building"):
        shape = polygons(geometry)[0].buffer(-0.5) if polygons(geometry) else None
        if shape is None or shape.is_empty:
            continue
        x0, y0, x1, y1 = [int(v * SCALE) for v in affinity.translate(shape, 0, -start).bounds]
        if x0 < 0 or y0 < 0 or x1 >= WIDTH * SCALE - 1 or y1 >= (end - start) * SCALE - 1:
            continue
        mask = Image.new("1", (x1 - x0 + 1, y1 - y0 + 1))
        for part in polygons(shape):
            ImageDraw.Draw(mask).polygon([(x * SCALE - x0, (y - start) * SCALE - y0) for x, y in part.exterior.coords], fill=1)
        pixels = picture[y0:y1 + 1, x0:x1 + 1][np.array(mask)]
        if len(pixels) >= 20:
            out[p["osm"].split("@")[0]] = roof_colour(pixels)
    return out


def fields(picture, start, end):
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
            cells = raster(geometry)[start:end:2, ::2]
            out[cells & ~green] = CROPS.index(crop)
    return out


def trees(picture, start, end):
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
    for geometry, p in load("land"):  # The woods of the valley are planted without the images.
        if p["class"] == "forest":
            free[VILLAGE:] &= ~raster(geometry)[VILLAGE:]
    gardens, free = gardens[start:end], free[start:end]
    at = (np.arange(end - start) * SCALE).astype(int), (np.arange(WIDTH) * SCALE).astype(int)
    grid = np.where(free, score[np.ix_(*at)], -99)
    # The best place first; those around it are out then.
    ys, xs = np.nonzero(grid >= 14)
    best = np.argsort(-grid[ys, xs], kind="stable")
    out = []
    for y, x in zip(ys[best].tolist(), xs[best].tolist()):
        if grid[y, x] < 14:
            continue
        room = 9 if gardens[y, x] else 6  # Between houses much else is dark and rough.
        if gardens[y, x] and grid[y, x] < 19:
            grid[y, x] = -99
            continue
        j, i = int(y * SCALE), int(x * SCALE)
        out.append([int(x), int(y) + start, int(g[j, i] > r[j, i] + 6 and mean[j, i] < 75)])
        yy, xx = np.ogrid[max(0, y - room):min(end - start, y + room + 1), max(0, x - room):min(WIDTH, x + room + 1)]
        grid[max(0, y - room):y + room + 1, max(0, x - room):x + room + 1][(yy - y) ** 2 + (xx - x) ** 2 <= room * room] = -99
    return out


if __name__ == "__main__":
    from collections import Counter

    # Each part is read on its own, so that a new part changes nothing in the others.
    data, crops = {"roofs": {}, "trees": []}, []
    for rows, *part in ((None, 0, HEIGHT),) if WESTERN else ((VILLAGE_ROWS, 0, VILLAGE), (VALLEY_ROWS, VILLAGE, HEIGHT)):
        picture = western(sys.argv[1]) if WESTERN else aerial(sys.argv[1], rows, *part)
        data["roofs"] |= roofs(picture, *part)
        data["trees"] += trees(picture, *part)
        crops.append(fields(picture, *part))
    data = {"roofs": dict(sorted(data["roofs"].items())), "trees": sorted(data["trees"])}
    (HERE / SOURCE / "aerial.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    Image.fromarray(np.vstack(crops)).save(HERE / SOURCE / "fields.png", optimize=True)
    print("roofs:", dict(Counter(data["roofs"].values())), "trees:", len(data["trees"]))
