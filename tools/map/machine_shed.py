"""The barn with open bays for tractors and machines, see source/machine_shed.json."""

import json
from pathlib import Path

import shapely
from shapely.geometry import Point

SOURCE = Path(__file__).parent / "source" / "machine_shed.json"


def read():
    return json.loads(SOURCE.read_text())


def build(buildings, things):
    """Gives the barn its look and keeps the way into it free. The building keeps its number, and nothing else moves."""
    plan = read()
    look = dict(plan["building"])
    b = buildings[look.pop("number")]
    for key in ("wing", "back", "solar", "doors"):
        b.pop(key, None)
    b.update(look="shed", **look)
    ground = shapely.union_all([shapely.box(*box) for box in plan["clear"]])
    things[:] = [t for t in things if not ground.contains(Point(t[1:3]))] + plan["things"]
    things.sort(key=lambda t: (t[2], t[1]))


def pave(land, names):
    """Lays the floor that is seen through the bays; `land` has two pixels per metre."""
    left, top, right, bottom = (round(v * 2) for v in read()["floor"])
    land[top:bottom, left:right] = names.index("barn")
