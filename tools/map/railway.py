"""The two through tracks of the main line in the town. There the data cut the tracks at every switch.

From the seam in the east each track follows the pieces that bend the least, as far as the western
rim. The northern one runs to the west and the southern one to the east, as in the other parts.
"""

import heapq
import math
from itertools import permutations

from shapely.geometry import LineString, Point

BEND = 0.35  # A train does not turn more than so much from one piece to the next, in radians.


def turn(a, b, c):
    """How much a way from a by b to c bends."""
    there, on = math.atan2(b[1] - a[1], b[0] - a[0]), math.atan2(c[1] - b[1], c[0] - b[0])
    return abs((on - there + math.pi) % math.tau - math.pi)


def follow(pieces, first, closed=()):
    """The pieces from the one at the seam to the western rim, by their numbers, each so that it runs to the west."""
    west = {i: p if p[0][0] > p[-1][0] else p[::-1] for i, p in enumerate(pieces) if i not in closed}
    starts = {}
    for i, p in west.items():
        starts.setdefault(tuple(p[0]), []).append(i)
    queue, done = [(0, first, [first])], set()
    while queue:
        bends, i, way = heapq.heappop(queue)
        if i in done:
            continue
        done.add(i)
        p = west[i]
        if p[-1][0] < 0:
            return bends, [(k, west[k]) for k in way]
        for k in starts.get(tuple(p[-1]), []):
            bend = turn(p[-2], p[-1], west[k][1])
            if bend < BEND:
                heapq.heappush(queue, (bends + bend, k, way + [k]))
    return None


def through(pieces, seam, rows):
    """All tracks, first the two through ones in one line each. `rows` is where these cross the seam, from north to south."""
    ends = [min((i for i, p in enumerate(pieces) if min(q[0] for q in p) < seam < max(q[0] for q in p)), key=lambda i: abs(height(pieces[i], seam) - y)) for y in rows]
    best = None
    for one, other in permutations((0, 1)):
        a = follow(pieces, ends[one], (ends[other],))
        b = a and follow(pieces, ends[other], [k for k, _ in a[1]])
        if b and (best is None or a[0] + b[0] < best[0]):
            best = a[0] + b[0], *(w for _, w in sorted(((one, a[1]), (other, b[1])), key=lambda t: t[0]))
    lines = [[q for n, (_, p) in enumerate(way) for q in p[n > 0:]] for way in best[1:]]
    used = {k for way in best[1:] for k, _ in way}
    return [lines[0], lines[1][::-1], *(p for i, p in enumerate(pieces) if i not in used)]


def passes(line, spots):
    """Whether a track lies at one of these places."""
    return any(LineString(line).distance(Point(q)) < 0.5 for q in spots)


def height(line, x):
    """Where a line passes x."""
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        if min(ax, bx) <= x <= max(ax, bx) and ax != bx:
            return ay + (x - ax) * (by - ay) / (bx - ax)
    return math.inf
