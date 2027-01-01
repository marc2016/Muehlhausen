"""Halls and sheds that OpenStreetMap lacks and the aerial images show, see source/halls.json."""

import json
from pathlib import Path

import shapely
from shapely.geometry import LineString

LOOK = {"form": "halle", "roof": "grau", "wall": "grau", "floors": 1, "shape": "gabled", "ridge": "side"}


def read():
    return json.loads((Path(__file__).parent / "source" / "halls.json").read_text())["halls"]


def box(hall, beside=0, front=0):
    return shapely.box(hall["x"] - beside, hall["y"] - beside, hall["x"] + hall["w"] + beside, hall["y"] + hall["h"] + front)


def aprons():
    """The slabs before the gates."""
    return [(shapely.box(h["x"], h["y"] + h["h"] - 1, h["x"] + h["w"], h["y"] + h["h"] + h["apron"]), 0) for h in read() if h["apron"]]


def raise_halls(buildings, things, barriers):
    """Put up the halls and clear their ground.

    Saved games name a house by its number, so these come after all others. Nothing else moves.
    """
    for hall in read():
        room = box(hall, 1, max(2, hall["apron"]) + 1)
        if any(box(hall).intersects(shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]).buffer(-0.01)) for b in buildings):
            raise ValueError(f"The hall at {hall['x']}, {hall['y']} stands in another building")
        sight = box(hall, 1, 9)  # A tree here would hide the front.
        things[:] = [t for t in things if not (sight if t[0] == "tree" else room).contains(shapely.Point(t[1:3]))]
        left = []
        for kind, line in barriers:
            if not room.intersects(LineString(line)):
                left.append([kind, line])
                continue
            rest = LineString(line).difference(room)
            left += [[kind, [[round(x, 1), round(y, 1)] for x, y in part.coords]] for part in getattr(rest, "geoms", [rest]) if part.length > 1]
        barriers[:] = left
        buildings.append({**LOOK, **{k: v for k, v in hall.items() if k != "apron"}})
