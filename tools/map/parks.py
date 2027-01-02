"""The small parks of Unna, see source/town/parks.json: their ways, beds, trees and benches."""

import json
from functools import lru_cache
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point, Polygon

from area_town import BEFORE

SOURCE = Path(__file__).parent / "source" / "town" / "parks.json"
# What the plots lose before they are furnished; signs, lights and lamps stay where they are.
CLEARED = {"tree", "spruce", "blossom", "bush", "bench", "waste_basket", "planter", "windmill", "gnome", "bird_house", "street_lamp"}


@lru_cache
def read():
    return json.loads(SOURCE.read_text())["parks"]


def each(name):
    """All entries of this name, of every park."""
    return [entry for park in read() for entry in park.get(name, [])]


def moved(line):
    return [(x + BEFORE, y) for x, y in line]


def curved(line):
    """Cuts the corners of a line, so that it bends as a path does. Its ends stay."""
    for _ in range(3):
        cut = [q for a, b in zip(line, line[1:]) for q in ((a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25), (a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75))]
        line = [line[0], *cut[1:-1], line[-1]]
    return line


def without_old_ways(roads):
    """The roads without the ways of the data that the parks replace."""
    gone = {osm for park in read() for osm in park.get("left_out", [])}
    return [(g, p) for g, p in roads if p["osm"] not in gone]


def gravel():
    """The ways of gravel with half of their width, and the round places with the bed in their middle."""
    ways = [(LineString(curved(moved(way["line"]))), way["width"] / 2) for way in each("ways")]
    rounds = [Point(x + BEFORE, y).buffer(outer).difference(Point(x + BEFORE, y).buffer(inner)) for x, y, inner, outer in each("rounds")]
    return ways + [(place, 0) for place in rounds]


def paving():
    """The places of slabs around a bed."""
    return [(Polygon(moved(place["ring"]), [moved(place["bed"])]), 0) for place in each("paved")]


def cover(land, names):
    """Lets flowers grow high in some places of the lawn, and leaves lie below the trees. `land` has two pixels per metre."""
    for name in ("grass", "meadow", "forest"):
        img = Image.new("1", land.shape[::-1])
        for ring in each(name):
            ImageDraw.Draw(img).polygon([(x * 2 - 0.5, y * 2 - 0.5) for x, y in curved(moved([*ring, ring[0]]))], fill=1)
        land[np.array(img)] = names.index(name)


def build(things, barriers):
    """Clears the plots and puts up what stands in the parks."""
    for park in read():
        plot = Polygon(moved(park["plot"]))
        shapely.prepare(plot)
        things[:] = [t for t in things if t[0] not in CLEARED or not plot.contains(Point(t[1:3]))]
        things += [[kind, round(x + BEFORE, 2), y, *more] for kind, x, y, *more in park["things"]]
        barriers[:] = [b for b in barriers if not plot.contains(LineString(b[1]))]
        barriers += [[kind, [list(q) for q in moved(line)]] for kind, line in park.get("barriers", [])]
    things.sort(key=lambda t: (t[2], t[1]))


def beds():
    """The flower beds as lines with half of their width, in metres of the whole map."""
    return each("beds")
