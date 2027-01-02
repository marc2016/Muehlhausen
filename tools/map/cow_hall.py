"""The large cowshed in the north that one walks through, see source/cow_hall.json."""

import json
from pathlib import Path

import shapely
from shapely.geometry import Point

SOURCE = Path(__file__).parent / "source" / "cow_hall.json"


def read():
    return json.loads(SOURCE.read_text())


def build(buildings, things):
    """Gives the hall its look and keeps the ways to both gates free. The building keeps its number, and nothing else moves."""
    plan = read()
    look = dict(plan["building"])
    buildings[look.pop("number")].update(look="byre", **look)
    ground = shapely.union_all([shapely.box(*box) for box in plan["clear"]])
    things[:] = [t for t in things if not ground.contains(Point(t[1:3]))] + plan["things"]
    things.sort(key=lambda t: (t[2], t[1]))


def pave(land, names):
    """Lays the floor that is seen through the bays; `land` has two pixels per metre."""
    for left, top, right, bottom in read()["floors"]:
        land[top * 2:bottom * 2, left * 2:right * 2] = names.index("barn")
