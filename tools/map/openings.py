"""Gaps in fences and hedges where a place would be closed on all sides, see source/openings.json."""

import json
from pathlib import Path

from shapely.geometry import LineString, Point

SOURCE = Path(__file__).parent / "source" / "openings.json"
# What people put around gardens and meadows; the walls and rails of roads, bridges and streams stay whole.
KINDS = ("fence", "hedge", "low_wall", "mesh", "pasture", "white")
# A shorter rest would be a single post.
SHORT = 0.7


def read():
    return json.loads(SOURCE.read_text())["openings"]


def build(barriers):
    """Cuts the openings. Comes last, so that it sees every fence and nothing else moves."""
    gaps = [Point(x, y).buffer(r) for x, y, r in read()]
    out = []
    for kind, line in barriers:
        run = LineString(line) if kind in KINDS else None
        near = [gap for gap in gaps if run and run.intersects(gap)]
        if not near:
            out.append([kind, line])
            continue
        for gap in near:
            run = run.difference(gap)
        out += [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords]] for part in getattr(run, "geoms", [run]) if part.length > SHORT]
    barriers[:] = out
