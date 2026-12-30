"""Checks of the finished map: python3 -m unittest discover tools/map"""

import hashlib
import unittest

import numpy as np
from PIL import Image
from shapely.geometry import LineString, Point

import build_map
from area import HEIGHT, WIDTH


def digest():
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(build_map.OUT.iterdir())}


class MapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.committed = digest()
        cls.map = build_map.build()

    def test_committed_map_is_up_to_date(self):
        self.assertEqual(self.committed, digest())

    def test_every_street_is_reachable_by_car(self):
        seen = self.map["seen"]
        drivable = build_map.PAVED | {"service", "track"}
        missing = []
        for g, p in build_map.load("segment"):
            if p["subtype"] != "road" or p["class"] not in drivable or not p.get("name"):
                continue
            for line in getattr(g, "geoms", [g]):
                points = [line.interpolate(d) for d in range(0, int(line.length) + 1, 2)]
                inside = [q for q in points if 4 < q.x < WIDTH - 4 and 4 < q.y < HEIGHT - 4]
                hit = sum(seen[int(q.y) - 2:int(q.y) + 2, int(q.x) - 2:int(q.x) + 2].any() for q in inside)
                if len(inside) > 5 and hit / len(inside) < 0.95:
                    missing.append((p["name"], p["class"], int(hit), len(inside)))
        # Lise-Meitner-Straße joins the other streets only south of the map.
        self.assertEqual({"Lise-Meitner-Straße"}, {m[0] for m in missing})

    def test_streets_are_free_of_obstacles(self):
        road = np.isin(self.map["ground"], list(build_map.ROAD))
        self.assertFalse((road & self.map["taken"]).any())
        for b in self.map["world"]["buildings"]:
            self.assertFalse(road[b["y"]:b["y"] + b["h"], b["x"]:b["x"] + b["w"]].any(), b)
        firm = [t for t in self.map["world"]["things"] if t[0] not in ("bush", "reeds", "car")]
        self.assertEqual([], [t for t in firm if road[int(t[2] - 0.1), int(t[1])]])
        for kind, line in self.map["world"]["barriers"]:
            for a, b in zip(line, line[1:]):
                for t in np.linspace(0, 1, 9):
                    x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                    self.assertFalse(road[int(y), int(x)], (kind, a, b))

    def test_aerial_facts_are_on_the_map(self):
        facts = build_map.aerial_facts()
        roofs = {b["roof"] for b in self.map["world"]["buildings"]}
        self.assertLessEqual(set(facts["roofs"].values()), roofs)
        self.assertGreater(sum("solar" in b for b in self.map["world"]["buildings"]), 80)

    def test_street_signs_name_streets_nearby(self):
        streets = self.map["world"]["streets"]
        signs = [t for t in self.map["world"]["things"] if t[0] == "street_sign"]
        self.assertGreater(len(signs), 25)
        for _, x, y, names in signs:
            for name in names:
                self.assertLess(min(LineString(l).distance(Point(x, y)) for l in streets[name] if len(l) > 1), 25, name)

    def test_heights(self):
        image = np.array(Image.open(build_map.OUT / "height.png")).astype(float)
        height = build_map.LOW + image[..., 0] + image[..., 1] / 256
        self.assertEqual((HEIGHT // 4 + 1, WIDTH // 4 + 1), height.shape)
        # The village lies in a hollow between the Hellweg in the south and the hill in the east.
        self.assertGreater(height[-1].mean(), height[0].mean() + 25)
        self.assertLess(abs(np.diff(height, axis=0)).max(), 2)

    def test_parked_cars_leave_the_streets_free(self):
        streets = [g.buffer(build_map.ROADS[p["class"]][1] / 2) for g, p in build_map.load("segment")
                   if p["subtype"] == "road" and p["class"] in build_map.PAVED | {"service"}]
        cars = [Point(t[1], t[2] - 2) for t in self.map["world"]["things"] if t[0] == "car"]
        self.assertTrue(cars)
        self.assertEqual([], [c.wkt for c in cars if any(s.contains(c) for s in streets)])


if __name__ == "__main__":
    unittest.main()
