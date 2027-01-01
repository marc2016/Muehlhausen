"""Download the height of the ground into source/height.png.

The data are the Terrain Tiles on AWS (https://registry.opendata.aws/terrain-tiles/), which
for Germany are made from EU-DEM and SRTM, one value for about 30 metres. The file has one
pixel for 16 metres; the height is its value / 256 + LOW metres, with 16 bits.

    python3 tools/map/fetch_height.py
    python3 tools/map/fetch_height.py west   # the part with Uelzen, into source/west/
    python3 tools/map/fetch_height.py town   # the part with Unna, into source/town/
"""

import io
import math
import sys
import urllib.request

import numpy as np
from PIL import Image

if "west" in sys.argv[1:2]:
    import area_west

    sys.modules["area"] = area_west
elif "town" in sys.argv[1:2]:
    import area_town

    sys.modules["area"] = area_town

from area import HEIGHT, M_LAT, M_LON, NORTH, SOURCE, WEST, WIDTH
from build_map import HERE, LOW

ZOOM, STEP = 13, 16
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{}/{}/{}.png"


def main():
    y, x = np.mgrid[0:HEIGHT // STEP + 1, 0:WIDTH // STEP + 1] * STEP
    lon, lat = np.radians(WEST + x / M_LON), np.radians(NORTH - y / M_LAT)
    size = 256 * 2 ** ZOOM
    px = (lon / math.pi + 1) / 2 * size - 0.5
    py = (1 - np.arcsinh(np.tan(lat)) / math.pi) / 2 * size - 0.5
    left, top = int(px.min()) // 256, int(py.min()) // 256
    right, bottom = int(px.max() + 1) // 256, int(py.max() + 1) // 256
    rows = []
    for j in range(top, bottom + 1):
        row = []
        for i in range(left, right + 1):
            with urllib.request.urlopen(URL.format(ZOOM, i, j), timeout=30) as answer:
                row.append(np.asarray(Image.open(io.BytesIO(answer.read())).convert("RGB")).astype(float))
        rows.append(np.hstack(row))
    tiles = np.vstack(rows)
    metres = tiles[..., 0] * 256 + tiles[..., 1] + tiles[..., 2] / 256 - 32768
    px, py = px - left * 256, py - top * 256
    a, b = px.astype(int), py.astype(int)
    p, q = px - a, py - b
    height = (metres[b, a] * (1 - p) + metres[b, a + 1] * p) * (1 - q) + (metres[b + 1, a] * (1 - p) + metres[b + 1, a + 1] * p) * q
    print(f"{height.min():.1f} to {height.max():.1f} metres")
    np.set_printoptions(linewidth=250)
    print(height[::8, ::8].round(1))
    Image.fromarray(np.clip((height - LOW) * 256, 0, 65535).astype(np.uint16)).save(HERE / SOURCE / "height.png")


if __name__ == "__main__":
    main()
