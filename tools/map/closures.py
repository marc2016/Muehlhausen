"""Closes every way that leaves the map: with a building site, a police road block, a fallen tree or plain boards.

This is the last step of build_map.py. It finds the ways at the rim by itself, so that it still
fits when the map grows, and it draws no lots of the others, so that nothing else moves.
"""

import math

import numpy as np
from shapely.geometry import LineString, Point

# How far inside the rim a way is closed, in metres; where a junction is nearer, it is less.
DEPTH = {"unna": 24, "works": 18, "police": 14, "tree": 15, "boards": 9}
CLOSE = 14  # Of two ways so near to each other the second one gets plain boards.
SHORT = 7  # A way that is at the rim for less than this only touches it.
# What closes which street, by the side of the map and its name; None leaves it open. What stands
# there is invented. The Werler Straße leads to Unna.
WAYS = {
    ("W", "Werler Straße"): "unna", ("E", "Werler Straße"): "police", ("N", "Heerener Straße"): "police",
    ("W", "Uelzener Dorfstraße"): "works", ("W", "Twiete"): "police", ("W", "Dreishofstraße"): "boards",
    ("W", "Stollenhofstraße"): "boards", ("W", "Marie-Curie-Straße"): "works", ("E", "Mühlhauser Berg"): "works",
    ("N", "Mühlhauser Berg"): "tree", ("E", "Siedlung"): "works",
}
# The others by their class, taking turns along the rim
TURNS = {"primary": ("police", "works"), "secondary": ("police", "works"), "tertiary": ("works", "police"),
         "residential": ("works", "boards"), "track": ("tree", "boards"), "path": ("tree", "boards")}


def runs(row):
    """From where to where a row of the picture lies on a way."""
    on = np.concatenate([[False], row < 128, [False]])
    return list(zip(*(np.nonzero(on[1:] != on[:-1])[0].reshape(-1, 2).T.tolist()))) if on.any() else []


def trace(field, side, start):
    """The middle and the width of a way for each metre from the rim on."""
    size = field.shape[0 if side in "NS" else 1]
    middle, out = sum(start) / 2, []
    for deep in range(1, 40):
        at = deep if side in "NW" else size - 1 - deep
        here = [r for r in runs(field[at] if side in "NS" else field[:, at]) if r[0] - 1 <= middle <= r[1] + 1]
        if not here:
            break
        middle = sum(here[0]) / 2
        wide = here[0][1] - here[0][0]
        if out and wide > out[0][3] * 1.35 + 1.5:
            break
        x, y = (middle, at + 0.5) if side in "NS" else (at + 0.5, middle)
        out.append((deep, x, y, wide))
    return out


def ways(edges, roads):
    """Every way that leaves the map, as [side, kind, the places along its middle from the rim on]."""
    found, height, width = [], *edges.shape[:2]
    for side in "NWES":
        for channel in (1, 2):
            field = edges[:, :, channel]
            rim = {"N": field[1], "S": field[height - 2], "W": field[:, 1], "E": field[:, width - 2]}[side]
            for start in runs(rim):
                line = trace(field, side, start)
                if len(line) < SHORT:
                    continue
                middle = Point(line[3][1:3])
                p = min(roads, key=lambda r: r[0].distance(middle))[1]
                if p["class"] != "motorway":
                    found.append(((side, p.get("name")), p["class"] if channel == 1 else "path", line))
    out, count = [], {}
    for key, sort, line in sorted(found, key=lambda f: f[0] not in WAYS):  # Those in the table go first.
        turns = TURNS.get(sort, ("boards",))
        if key in WAYS:
            kind = WAYS[key]
        elif any(math.dist(line[0][1:3], other[0][1:3]) < CLOSE for *_, other in out):
            kind = "boards"
        else:
            kind = turns[count.get(turns, 0) % len(turns)]
            count[turns] = count.get(turns, 0) + 1
        if kind:
            out.append((key[0], kind, line))
    return out


TALL = ("tree", "spruce", "willow", "pollard", "ivy_tree", "blossom", "thuja")


def close(edges, slabs, roads, things, barriers, drains, manholes, seam):
    """Closes the ways: returns `closures`, `works` and `guards` for world.json.

    Changes the ground and the lists that it is given: at building sites the street is dug up.
    At the side `seam` the map goes on, so the ways stay open there.
    """
    closures, works, guards = [], [], []
    height, width = edges.shape[:2]
    for number, (side, kind, line) in enumerate(ways(edges, roads)):
        line = line[:DEPTH[kind]]
        if side == seam:
            continue
        deep, x, y, _ = line[-1]
        near = line[max(0, len(line) - 7)]
        long = math.dist((x, y), near[1:3])
        u, v = (near[1] - x) / long, (near[2] - y) / long
        half = line[-1][3] / 2 * max(abs(u), abs(v))
        across = abs(u) > abs(v)  # The way goes to the left or right, so what closes it stands across.

        def at(out, side=0):
            """Metres out of the map and to the right of the way."""
            return round(x + u * out - v * side, 2), round(y + v * out + u * side, 2)

        def put(what, out, side=0, lower=0):
            a, b = at(out, side)
            works.append([what, a, round(b + lower, 2)])

        def stand(role, out, side=0):
            guards.append([role, *at(out, side)])

        closures.append([round(x, 2), round(y, 2), round(u, 3), round(v, 3), round(half, 2)])
        turn = -1 if number % 2 else 1
        fence = "tape" if kind in ("police", "tree") else "boards"
        barriers.append([fence, [list(at(0, -half - 1)), list(at(0, half + 1))]])
        if kind in ("unna", "works"):
            for n in range(count := max(3, round(half))):
                put("beacon", -0.9, (n / (count - 1) * 2 - 1) * (half - 0.3), 0.3)
            put("works_sign", -5, half + 1.6)
        if kind == "unna":
            put("closed_sign", -1.5, half + 1.8)
            put("site_unna", 7.5, half + 1.2)
            put("site_office", 12, -half - 4.5)
            put("digger", 9, -1, 1.5)
            put("sand_heap", 17, 3.5)
            put("loader", 16, -3, 1.5)
            put("pipes", 4.5, -half - 4)
            put("earth_heap", 18, half + 2.5)
            for side in (-1, 1):
                barriers.append(["site_fence", [list(at(0, side * (half + 1))), list(at(0, side * (half + 8)))]])
            stand("worker", 2.2, 1.5)
            stand("worker", 12.5, 3)
        elif kind == "works":
            put(("digger", "loader")[number % 2], min(deep - 6, 8), turn * 0.8, 1.5)
            put(("earth_heap", "sand_heap")[number % 2], deep - 4, -turn * 1.5, 0.8)
            put("pipes", 4, -turn * (half + 2.2))
            stand("worker", 2, -turn * (half - 1.2))
        elif kind == "police":
            put("police_across" if across else "police_along", 4, 0, 2.3 if across else 1)
            put("closed_sign", -1.5, half + 1.8)
            for side in (-1, 1):
                put("beacon", -0.9, side * (half - 0.3), 0.3)
            stand("police", -1.8, 0.4)
        elif kind == "tree":
            put("fallen_tree_down" if across else "fallen_tree", 9 if v > 0.5 else 4.5, 0, 5 if across else 0.8)
            stand("forester", -1.6, turn * 0.8)
        else:
            put("closed_sign", -1.2, half + 1.4)
        # Nothing else stands on the closed end or hides it.
        room = LineString([at(-3), at(deep)]).buffer(half + (9 if kind == "unna" else 3), cap_style="flat")
        for t in things[:]:
            spots = [(t[1], t[2] - up) for up in ((0, 4, 7) if t[0] in TALL else (0,))]
            if t[0] not in ("street_sign", "traffic_light", "bus_stop") and any(room.contains(Point(q)) for q in spots):
                things.remove(t)
        if kind in ("unna", "works"):
            dig(edges, slabs, x, y, u, v, half + 2.5)
            for holes in (drains, manholes):
                holes[:] = [h for h in holes if (h[0] - x) * u + (h[1] - y) * v < 2 or not room.contains(Point(h[0], h[1]))]
    works.sort(key=lambda t: (t[2], t[1]))
    return closures, works, guards


def dig(edges, slabs, x, y, u, v, half):
    """Takes the asphalt off, from a little behind the boards up to the rim."""
    height, width = edges.shape[:2]
    j, i = np.mgrid[0:height, 0:width]
    box = np.s_[max(0, int(y) - 45):int(y) + 45, max(0, int(x) - 45):int(x) + 45]
    dx, dy = i[box] + 0.5 - x, j[box] + 0.5 - y
    out, side = dx * u + dy * v, np.abs(dy * u - dx * v)
    here = side < half
    road, dirt = edges[box][:, :, 1].astype(int), edges[box][:, :, 2].astype(int)
    # Distances to the edge as in edge_field: 20 for each metre
    slabs[box] = np.where(here, np.clip(np.maximum(slabs[box].astype(int), 128 + (out - 3) * 20), 0, 255), slabs[box])
    edges[box][:, :, 1] = np.where(here, np.clip(np.maximum(road, 128 + (out - 3) * 20), 0, 255), road)
    edges[box][:, :, 2] = np.where(here, np.clip(np.minimum(dirt, np.maximum(road, 128 - (out - 2.6) * 20)), 0, 255), dirt)
