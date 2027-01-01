"""Joins the western part of the map to the first one. What lies left of x = 0 comes from the west.

Houses, streets and everything else of the first part keep their place and their number, because
saved games and the game's own code name them.
"""

import numpy as np

NEAR = 1.5  # Two ends of a line at the seam belong together if they are so near.


def shift(line, by):
    return [[round(x - by, 1), y] for x, y in line]


def side(line, left):
    """The pieces of a line on one side of the seam."""
    out, run = [], []
    inside = [(x <= 0) if left else (x >= 0) for x, _ in line]
    for i, q in enumerate(line):
        if i and inside[i] != inside[i - 1] and 0 not in (q[0], line[i - 1][0]):
            (ax, ay), (bx, by) = line[i - 1], q
            cut = [0, round(ay - ax * (by - ay) / (bx - ax), 1)]
            if inside[i]:
                run = [cut]
            else:
                out.append(run + [cut])
                run = []
        if inside[i]:
            run.append(q)
        elif run:
            out.append(run)
            run = []
    return [r for r in out + [run] if len(r) > 1]


def sew(home, west):
    """The lines of both parts: those of the first part in their order, longer where they go on in the west."""
    left = [p for line in west for p in side(line, True)]
    out = []
    for line in home:
        if min(x for x, _ in line) >= 0:
            out.append(line)
            continue
        for part in side(line, False):
            for end in (0, -1):
                if part[end][0] == 0:
                    other = next((p for p in left for e in (0, -1) if p[e][0] == 0 and abs(p[e][1] - part[end][1]) < NEAR), None)
                    if other:
                        left.remove(other)
                        other = other if other[-1][0] == 0 else other[::-1]
                        part = other + part[1:] if end == 0 else part[:-1] + other[::-1]
            out.append(part)
    return out + left


def meet(a, b):
    return a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"] and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"]


def houses(home, west, things):
    """The houses of both. One that the seam cut in two comes whole from the west, with the number that it had."""
    out, left = [dict(b) for b in home], [b for b in west if b["x"] < 0]
    for b in [b for b in left if b["x"] + b["w"] > 0]:
        same = [i for i, o in enumerate(out) if o["x"] <= 1 and meet(b, o)]
        left.remove(b)
        if same:
            out[max(same, key=lambda i: out[i]["w"] * out[i]["h"])] = b
        elif not any(meet(b, o) for o in out):
            left.append(b)
    for b in out[:]:  # Nothing may stand in the half that came with them.
        if b["x"] < 0:
            things[:] = [t for t in things if not (b["x"] - 1 < t[1] < b["x"] + b["w"] + 1 and b["y"] < t[2] < b["y"] + b["h"] + 1)]
    return out + [b for b in left if not any(meet(b, o) for o in out)]


def join(west, home, by):
    """Rasters and lists of the whole map; the western part begins `by` metres left of the first one."""
    out = {name: np.hstack([west[name][:, :by * step], home[name]]) for name, step in (("edges", 1), ("slabs", 1), ("land", 2))}
    a, b = west["world"], home["world"]

    def places(name, at=0):
        """Entries of the west that begin with a place."""
        return [[*t[:at], round(t[at] - by, 2), *t[at + 1:]] for t in a[name] if t[at] < by]

    def lines(name):
        return [shift(line, by) for line in a[name]]

    things = sorted(b["things"] + places("things", 1), key=lambda t: (t[2], t[1]))
    buildings = houses(b["buildings"], [{**o, "x": o["x"] - by} for o in a["buildings"]], things)
    barriers = [[kind, [q for q in shift(line, by) if q[0] < 0 or kind in ("parapet", "handrail", "culvert")]] for kind, line in a["barriers"] if min(x for x, _ in line) < by]
    halves = sorted({half for part in (a, b) for half, _ in part["streams"]})
    tarred = sorted({half for part in (a, b) for half, _ in part["tarred"]})
    lanes = sorted({half for part in (a, b) for half, _ in part["motorway"]})
    # A viaduct stands in one piece, so the one at the seam comes from the west.
    viaducts = [[shift(line, by) for line in pair] for pair in a["viaducts"] if min(x for line in pair for x, _ in line) < by]
    rails = sew(b["rails"], lines("rails"))
    world = {
        **b, "west": by, "width": b["width"] + by,
        "streams": [[h, line] for h in halves for line in sew([line for half, line in b["streams"] if half == h], [shift(line, by) for half, line in a["streams"] if half == h])],
        "rails": rails,
        "platforms": b["platforms"] + [[p[0] - by, p[1], p[2] - by, *p[3:]] for p in a["platforms"]],
        "gates": b["gates"] + [[round(g[0] - by, 2), *g[1:4], round(g[4] - by, 2), g[5]] for g in a["gates"]],
        "motorway": [[h, line] for h in lanes for line in sew([line for half, line in b["motorway"] if half == h], [shift(line, by) for half, line in a["motorway"] if half == h])],
        "viaducts": viaducts + [pair for pair in b["viaducts"] if min(x for line in pair for x, _ in line) >= 0],
        "mainRoads": sew(b["mainRoads"], lines("mainRoads")), "throughRoads": sew(b["throughRoads"], lines("throughRoads")),
        "fieldWays": sew(b["fieldWays"], lines("fieldWays")),
        "tarred": [[h, line] for h in tarred for line in sew([line for half, line in b["tarred"] if half == h], [shift(line, by) for half, line in a["tarred"] if half == h])],
        "marks": [m for m in b["marks"] if m[0] >= 0] + [[round(m[0] - by, 2), m[1], round(m[2] - by, 2), *m[3:]] for m in a["marks"] if m[0] < by],
        "barriers": b["barriers"] + [[kind, line] for kind, line in barriers if len(line) > 1],
        "places": sorted(b["places"] + [{**p, "x": p["x"] - by} for p in a["places"] if p["x"] < by], key=lambda p: p["name"]),
        "streets": {name: sew(b["streets"].get(name, []), [shift(line, by) for line in a["streets"].get(name, [])]) for name in sorted({*a["streets"], *b["streets"]})},
        "buildings": buildings, "things": things,
        "works": sorted(b["works"] + places("works", 1), key=lambda t: (t[2], t[1])),
        "guards": b["guards"] + places("guards", 1),
        "animals": b["animals"] + places("animals", 1),
        **{name: b[name] + places(name) for name in ("zebras", "drains", "manholes", "lights", "goals", "closures")},
        "pitches": b["pitches"] + places("pitches", 1),
    }
    return {**out, "world": world}
