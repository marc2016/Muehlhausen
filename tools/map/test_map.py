"""Checks of the finished map: python3 -m unittest discover tools/map"""

import hashlib
import math
import unittest

import numpy as np
import shapely
from PIL import Image
from shapely.ops import unary_union
from shapely.geometry import LineString, Point

import build_map
import bus_station
import centre
import cow_hall
import estate
import firehouse
import kindergarten
import market
import henhouse
import machine_shed
import oldtown
import openings
import parks
import ring
import playground
import restareas
import school
import sports
from area import HEIGHT, VILLAGE, WIDTH
from area_town import BEFORE as LEFT
from area_west import GROWN
from signs import GARDEN, LOOSE, PLANTS, ROAD_SIGNS, SIGNS, UNLIT, size_of


def digest():
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(build_map.OUT.iterdir())}


def part(name):
    """The part of Mühlhausen in an image; the whole map begins further west."""
    image = np.array(Image.open(build_map.OUT / name))
    return image[:, image.shape[1] * LEFT // (LEFT + WIDTH):]


class MapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.committed = digest()
        cls.map = build_map.build()

    def test_uelzen_continues_the_village_in_the_west(self):
        whole, home = self.map["whole"]["world"], self.map["world"]
        self.assertEqual((LEFT, LEFT + WIDTH), (whole["west"], whole["width"]))
        # Nothing in Mühlhausen has moved, but for the houses on the old border.
        kept = {(b["x"], b["y"]) for b in whole["buildings"]}
        kept |= {tuple(a["building"]["at"]) for a in restareas.read()["areas"]}
        self.assertEqual([], [b for b in home["buildings"] if b["x"] > 30 and (b["x"], b["y"]) not in kept])
        self.assertGreater(sum(-GROWN < b["x"] < 0 for b in whole["buildings"]), 700)
        self.assertEqual(len(whole["buildings"]), len({(b["x"], b["y"]) for b in whole["buildings"]}))
        # Streets lead across the old border, and nothing there closes them.
        self.assertTrue(any(min(x for x, _ in line) < -100 and max(x for x, _ in line) > 100 for line in whole["streets"]["Uelzener Dorfstraße"]))
        self.assertEqual([], [c for c in whole["closures"] if abs(c[0]) < 40 and 40 < c[1] < HEIGHT - 40])

    def test_the_ring_of_unna_is_one_way_and_leads_below_the_town_hall(self):
        world = self.map["whole"]["world"]
        (tunnel,) = world["tunnels"]
        line = LineString(tunnel["line"])
        # It begins and ends where the ramps do, and is driven to the west like they are.
        ramps = world["streets"]["Ringtunnel"]
        for end in (tunnel["line"][0], tunnel["line"][-1]):
            self.assertTrue(any(end in (ramp[0], ramp[-1]) for ramp in ramps), end)
        self.assertGreater(tunnel["line"][0][0], tunnel["line"][-1][0])
        self.assertIn(tunnel["line"], world["oneWays"])
        # The pieces of the ring follow each other from one to the next all around the old town.
        starts = {tuple(piece[0]) for piece in world["oneWays"]}
        ring_ = [piece for piece in world["oneWays"] if piece[0][0] < -2100]
        self.assertGreater(sum(tuple(piece[-1]) in starts for piece in ring_), 0.9 * len(ring_))
        self.assertGreater(sum(LineString(piece).length for piece in world["threeLanes"]), 400)
        # Two houses stand above it, and nothing above the entrances.
        above = {b["town"]["sign"] for b in world["buildings"] if "sign" in (b.get("town") or {}) and shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]).intersects(line.buffer(tunnel["half"]))}
        self.assertEqual({"RATHAUS", "ALTE POST"}, above)
        lids = ring.lids(line, tunnel["half"])
        self.assertFalse([b for b in world["buildings"] if shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]).intersects(lids)])
        self.assertFalse([t for t in world["things"] if lids.contains(Point(t[1], t[2]))])

    def test_lights_in_unna_need_no_zebra_crossing(self):
        world = self.map["whole"]["world"]
        lights = [light for light in world["lights"] if light[0] < -2000]
        self.assertGreater(len(lights), 20)
        for kind, x, y, *_ in world["things"]:
            if kind == "information" and x < -2000:
                self.assertFalse(ring.signalled(x, y, lights), (x, y))
        for x, y, _, _, _, *ford in world["zebras"]:
            if x < -2000:
                self.assertEqual(bool(ford), ring.signalled(x, y, lights), (x, y))

    def test_the_parks_of_unna_are_furnished(self):
        whole = self.map["whole"]
        world, asphalt = whole["world"], whole["edges"][:, :, 1] < 128
        gravel, slabs = whole["edges"][:, :, 2] < 128, whole["slabs"] < 128
        things = {tuple(t[:3]) for t in world["things"]}
        for park in parks.read():
            for kind, x, y, *_ in park["things"]:
                self.assertIn((kind, x, y), things)
                at = int(y), int(x + LEFT)
                self.assertFalse(asphalt[at], (kind, x, y))
                if kind in ("tree", "spruce", "blossom", "bush"):
                    self.assertFalse(gravel[at] or slabs[at], (kind, x, y))
            # What the data had there is gone.
            plot = shapely.Polygon(park["plot"])
            benches = [t for t in world["things"] if t[0] == "bench" and plot.contains(Point(t[1:3]))]
            self.assertEqual(len(benches), sum(t[0] == "bench" and plot.contains(Point(t[1:3])) for t in park["things"]))
        self.assertEqual(parks.beds(), world["beds"])
        for x, y, inner, outer in parks.each("rounds"):
            self.assertFalse(gravel[int(y), int(x + LEFT)])
            self.assertTrue(gravel[int(y), int(x + LEFT + (inner + outer) / 2)])

    def test_cars_of_unna_stand_in_bays(self):
        whole = self.map["whole"]
        world, asphalt = whole["world"], whole["edges"][:, :, 1] < 128
        lines = {(x, y1) for x, _, _, y1 in world["bays"]}
        ground = unary_union([g.buffer(1.5) for g in centre.car_parks()])
        cars = [t for t in world["things"] if t[0] == "car" and ground.contains(Point(t[1:3]))]
        self.assertGreater(len(cars), 200)
        for _, x, y in cars:
            foot = round(y + 0.45)
            left = round(x - centre.BAY / 2, 2)
            # Between two lines, and on asphalt, not on a lawn
            self.assertTrue(any((left, f) in lines and (round(left + centre.BAY, 2), f) in lines for f in (foot, foot + 0.5, foot - 0.5)) or
                            any(abs(lx - left) < 0.02 and 0.2 < ly - y < 0.8 for lx, ly in lines), (x, y))
            self.assertTrue(asphalt[int(y - 2), int(x + LEFT)], (x, y))
        # The large car parks that the data lack are there.
        for ring_ in centre.plan()["car_parks"]:
            self.assertGreater(sum(shapely.Polygon(ring_).contains(Point(t[1:3])) for t in cars), 5)
        # The game stays fast: not many more cars than before.
        self.assertLess(sum(t[0] == "car" for t in world["things"]), 900)

    def test_the_old_town_of_unna_is_built_of_stone(self):
        whole = self.map["whole"]
        world, land = whole["world"], whole["land"]
        names = world["land"]
        west = world["west"]
        inside, garden = centre.gardens(land, names, west)
        green = np.isin(land, [names.index("grass"), names.index("meadow")])
        self.assertFalse((inside & green & ~garden & ~centre.laid("grass", land, west)).any())
        self.assertTrue((inside & green).any())
        self.assertGreater((land == names.index("cobbles")).sum(), 20000)
        stone = inside & np.isin(land, [names.index("paving"), names.index("cobbles")])
        for kind, x, y, *_ in world["things"]:
            if kind in centre.PLOT:
                self.assertFalse(stone[int(y * 2), int((x + west) * 2)], (kind, x, y))

    def test_waste_baskets_stand_in_the_inner_city_of_unna(self):
        whole = self.map["whole"]
        world, land, asphalt = whole["world"], whole["land"], whole["edges"][:, :, 1]
        west = world["west"]
        x0, y0, x1, y1 = centre.plan()["frame"]
        baskets = [(x, y) for kind, x, y, *_ in world["things"] if kind == "waste_basket" and x0 < x < x1 and y0 < y < y1]
        self.assertGreater(len(baskets), 60)
        self.assertLess(len(baskets), 140)
        # Each is a thing of its own, at a place of its own.
        self.assertEqual(len(set(baskets)), len(baskets))
        new = [q for q in baskets if land[int(q[1] * 2), int((q[0] + west) * 2)] == world["land"].index("paving")]
        self.assertGreater(len(new), 60)
        for x, y in new:
            self.assertGreaterEqual(asphalt[int(y), int(x + west)], 128, (x, y))
        self.assertEqual(world["plazas"], centre.plan()["squares"])

    def test_every_way_out_of_uelzen_and_unna_is_closed(self):
        world, asphalt = self.map["whole"]["world"], self.map["whole"]["edges"][:, :, 1] < 128
        rim = LineString([(0, 0), (-LEFT, 0), (-LEFT, HEIGHT), (0, HEIGHT)])
        for name, lines in world["streets"].items():
            for line in lines:
                if len(line) < 2 or name.startswith("A "):
                    continue
                q = LineString(line).intersection(rim)
                for end in getattr(q, "geoms", [q]):
                    # A footpath only follows the rim in places.
                    if not end.is_empty and asphalt[min(HEIGHT - 2, max(1, int(end.y))), max(1, int(end.x + LEFT))]:
                        self.assertLess(min(math.dist((end.x, end.y), c[:2]) for c in world["closures"]), 50, (name, end))

    def test_unna_continues_uelzen_in_the_west(self):
        whole, town = self.map["whole"]["world"], self.map["town"]
        report = town["report"]
        self.assertGreater(report["buildings"] / (report["buildings"] + report["without room"]), 0.95)
        # The houses of the old map come first, in their order, because saved games name a house by its number.
        old = whole["buildings"][:self.map["numbered"]]
        self.assertEqual([], [b for b in old if b["x"] + b["w"] <= -GROWN])
        self.assertEqual([], [b for b in whole["buildings"][self.map["numbered"]:] if b["x"] >= -GROWN])
        # Streets lead across the seam, and nothing there closes them.
        for name in ("Uelzener Weg",):
            self.assertTrue(any(min(x for x, _ in line) < -GROWN - 30 and max(x for x, _ in line) > -GROWN + 30 for line in whole["streets"][name]), name)
        self.assertEqual([], [c for c in whole["closures"] if abs(c[0] + GROWN) < 40 and 40 < c[1] < HEIGHT - 40])

    def test_landmarks_of_unna_stand_where_the_map_has_them(self):
        world, plan = self.map["whole"]["world"], oldtown.plan()
        built = [b for b in world["buildings"] if b.get("town")]
        self.assertEqual(len(plan["landmarks"]) + len(plan["looks"]), len(built))
        names = {p["name"]: p for p in world["places"]}
        for mark in plan["landmarks"]:
            place = names[mark["name"]]
            self.assertLess(min(math.dist((place["x"], place["y"]), (b["x"] + b["w"] / 2, b["y"] + b["h"])) for b in built), 30, mark["name"])
        self.assertIn("Markt Unna", names)

    def test_streets_of_unna_are_free_of_obstacles(self):
        town = self.map["town"]
        road = np.isin(town["ground"], list(build_map.ROAD))
        for b in town["world"]["buildings"]:
            at = np.s_[b["y"]:b["y"] + b["h"], b["x"]:b["x"] + b["w"]]
            # Footpaths lead right up to the walls of the church.
            self.assertFalse((road[at] & (town["ground"][at] != build_map.G["paving"]) if b.get("town") else road[at]).any(), b)
        self.assertGreater(town["report"]["reachable by car"], 0.97)

    def test_bus_station_of_unna_is_paved_and_has_its_roof(self):
        whole, plan = self.map["whole"], bus_station.read()
        x, y = -2258.5, 1262.9  # Once a meadow with a house on it
        self.assertEqual("paving", build_map.LAND[whole["land"][int(y * 2), int((x + LEFT) * 2)]])
        self.assertLess(whole["slabs"][int(y), int(x + LEFT)], 128)
        platform = shapely.Polygon(plan["platform"])
        self.assertEqual([], [b for b in whole["world"]["buildings"] if platform.intersects(shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]))])
        for kind, *at in plan["things"]:
            self.assertTrue(platform.contains(Point(at)), (kind, at))
        self.assertTrue(any(t[0] == "bus_stop" and t[3] == "Bahnhof Unna" and platform.contains(Point(t[1:3])) for t in whole["world"]["things"]))

    def test_roundabouts_of_unna_join_their_streets(self):
        world = self.map["whole"]["world"]
        corners = {tuple(p) for name in ("Kantstraße", "Hammer Straße") for line in world["streets"][name] for p in line}
        for line in world["oneWays"]:
            self.assertGreater(len(line), 1)
        for name, x, y in (("Hansastraße", -2679, 988), ("Viktoriastraße", -2649, 978), ("Viktoriastraße", -2402, 994)):
            end = min((p for line in world["streets"][name] for p in line), key=lambda p: math.dist(p, (x, y)))
            self.assertIn(tuple(end), corners, name)

    def test_through_tracks_lead_on_through_unna(self):
        world = self.map["whole"]["world"]
        north, south = map(LineString, world["rails"][:2])
        for line in (north, south):
            self.assertLess(line.bounds[0], -LEFT + 1)
            self.assertGreater(line.bounds[2], WIDTH - 1)
            self.assertTrue(line.is_simple)
            for a, b, c in zip(line.coords, line.coords[1:], line.coords[2:]):
                if math.dist(a, b) > 3 and math.dist(b, c) > 3:
                    turn = math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0])
                    self.assertLess(abs((turn + math.pi) % math.tau - math.pi), 0.35, b)
        self.assertFalse(north.crosses(south))
        # To the west in the north, to the east in the south.
        self.assertGreater(north.coords[0][0], north.coords[-1][0])
        self.assertLess(south.coords[0][0], south.coords[-1][0])

    def test_streams_of_unna_run_below_the_railway(self):
        world, west = self.map["whole"]["world"], shapely.box(-LEFT, 0, -960, HEIGHT)
        rails = unary_union([LineString(line) for line in world["rails"]])
        streams = [s for s in (LineString(line) for _, line in world["streams"]) if s.intersects(west)]
        self.assertTrue(streams)
        self.assertEqual([], [s.wkt for s in streams if s.intersection(west).distance(rails) < 3])

    def test_railway_runs_over_the_streets_of_unna(self):
        bridges = [b for b in self.map["whole"]["world"]["railBridges"] if len(b) == 4]
        for x, y in ((-2696, 1165), (-1889, 1265), (-2480, 1185), (-2836, 1160)):
            self.assertTrue(any(a <= x <= b and c <= y <= d for a, b, c, d in bridges), (x, y))

    def test_a_train_turns_round_in_unna(self):
        world = self.map["whole"]["world"]
        rails = shapely.union_all([LineString(line) for line in world["rails"]]).buffer(0.1)
        there, back = map(LineString, world["shuttle"])
        self.assertEqual(there.coords[0], back.coords[-1])
        self.assertEqual(there.coords[-1], back.coords[0])
        middles = [Point((p[0] + p[2]) / 2, (p[1] + p[3]) / 2) for p in world["platforms"]]
        houses = [shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in world["buildings"]]
        for line in (there, back):
            self.assertTrue(rails.contains(line))
            self.assertTrue(line.is_simple)
            self.assertEqual(3, len([q for q in middles if line.distance(q) < 0.3]))
            self.assertGreater(min(line.distance(h) for h in houses), 3)
            for a, b, c in zip(line.coords, line.coords[1:], line.coords[2:]):
                turn = math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0])
                self.assertLess(abs((turn + math.pi) % math.tau - math.pi), math.radians(6), b)
        # The platform is paved, free and joined to the street.
        slabs = self.map["whole"]["slabs"]
        x0, y0, x1, y1, side, depth = world["platforms"][-2]
        for t in (0.05, 0.3, 0.7, 0.95):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + side * (2 + depth / 2)
            self.assertLess(slabs[int(y), int(x + LEFT)], 128)
            self.assertFalse(any(h.distance(Point(x, y)) < 1 for h in houses))
        for y in range(1227, 1239):
            self.assertLess(slabs[y, int(-2302 + LEFT)], 128, y)

    def test_trains_stop_in_uelzen(self):
        world = self.map["whole"]["world"]
        place = next(p for p in world["places"] if p["name"] == "Bahnhof Uelzen")
        for line in map(LineString, world["rails"][:2]):
            self.assertLess(line.distance(Point(place["x"], place["y"])), 30)
        self.assertEqual(8, len(world["platforms"]))

    def test_fences_keep_people_off_the_tracks_of_unna(self):
        world = self.map["whole"]["world"]
        at_square, island = world["platforms"][-2:]
        self.assertGreaterEqual(at_square[5], 6)
        self.assertEqual(1, island[6])
        fences = unary_union([LineString(line) for kind, line in world["barriers"] if kind == "station_fence"])
        # From the square and from the street a fence stands before the nearest track.
        for x, y in ((-2330, 1232), (-2295, 1234), (-2260, 1250), (-2220, 1260)):
            track = min((LineString(r) for r in world["rails"]), key=lambda r: r.distance(Point(x, y)))
            way = LineString([(x, y), track.interpolate(track.project(Point(x, y)))])
            self.assertTrue(way.intersects(fences), (x, y))
        # Every siding of the station ends at a buffer stop.
        stops = [Point(t[1], t[2] - 1.5) for t in world["things"] if t[0] == "buffer_stop"]
        self.assertEqual(5, len(stops))
        for stop in stops:
            self.assertLess(min(Point(r[k]).distance(stop) for r in world["rails"] for k in (0, -1)), 0.5)

    def test_photographed_houses_in_uelzen_have_their_real_look(self):
        world = self.map["whole"]["world"]
        seen = build_map.json.loads((build_map.HERE / "source" / "west" / "fronts.json").read_text())
        for front in seen["fronts"]:
            x, y = front.pop("at")
            [house] = [b for b in world["buildings"] if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"]]
            self.assertEqual(front, {k: house.get(k) for k in front})
            self.assertTrue(house["floors"] > 1 or "upper" not in house, house)
        for kind, line in seen["barriers"]:
            self.assertIn([kind, line], world["barriers"])

    def test_farms_and_playground_of_uelzen_follow_the_aerial_images(self):
        world = self.map["whole"]["world"]
        plan = build_map.json.loads((build_map.HERE / "source" / "west" / "village.json").read_text())
        for barn in plan["buildings"]:
            x, y = barn.pop("at")
            [found] = [b for b in world["buildings"] if (b["x"], b["y"]) == (x, y)]
            self.assertEqual(barn, {k: found.get(k) for k in barn})
        for thing in plan["things"]:
            self.assertIn(thing, world["things"])
        for animal in plan["animals"]:
            self.assertIn(animal, world["animals"])
        self.assertGreater(sum("solar" in b for b in world["buildings"] if b["x"] < 0), 90)

    def test_tables_of_the_restaurant_leave_the_pavement_free(self):
        whole = self.map["whole"]
        things = [t for t in whole["world"]["things"] if t[0].startswith("taverna_")]
        self.assertGreater(len([t for t in things if t[0] != "taverna_olive"]), 2)
        street = [build_map.G["sidewalk"], *build_map.ROAD]
        for kind, x, y in things:
            # With the chairs, and a step behind them
            around = self.map["west"]["ground"][int(y - 2):int(y + 1.3), int(x + GROWN - 2.5):int(x + GROWN + 2.5)]
            self.assertFalse(np.isin(around, street).any(), (kind, x, y))

    def test_power_lines_hang_on_their_masts(self):
        world = self.map["whole"]["world"]
        masts = [t[1:3] for t in world["things"] if t[0] == "power_mast"]
        self.assertEqual(sorted(masts), sorted([x, y] for line in world["power"] for x, y, mast in line if mast))
        for x, y in masts:
            self.assertEqual([], [b for b in world["buildings"] if b["x"] <= x <= b["x"] + b["w"] and b["y"] <= y <= b["y"] + b["h"]])

    def test_trains_from_outside_go_from_rim_to_rim(self):
        world = self.map["whole"]["world"]
        rails = shapely.union_all([LineString(line) for line in world["rails"]]).buffer(0.1)
        self.assertEqual(2, len(world["through"]))
        for way in world["through"]:
            self.assertEqual({True}, {y < 0 or x > WIDTH for x, y in (way[0], way[-1])})
            self.assertTrue(rails.contains(LineString(way)))

    def test_loops_are_free_and_lead_back(self):
        world = self.map["whole"]["world"]
        rails = shapely.union_all([LineString(line) for line in world["rails"]]).buffer(0.1)
        houses = [shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in world["buildings"]]
        stops = []
        for loop in world["loops"]:
            line = LineString(loop + loop[:1])
            self.assertTrue(line.is_simple)
            self.assertTrue(rails.contains(line))
            left, top, right, bottom = line.bounds
            self.assertTrue(left > -GROWN + 5 and top > 5 and right < WIDTH - 5 and bottom < HEIGHT - 5)
            self.assertGreater(min(line.distance(h) for h in houses), 3)
            stops.append([n for n, (x0, y0, x1, y1, *_) in enumerate(world["platforms"]) if line.distance(Point((x0 + x1) / 2, (y0 + y1) / 2)) < 0.3])
            # Bends are soft enough for long wagons.
            round_ = loop + loop[:2]
            for a, b, c in zip(round_, round_[1:], round_[2:]):
                turn = math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0])
                self.assertLess(abs((turn + math.pi) % math.tau - math.pi), math.radians(6), b)
        # The small one stops in Mühlhausen and in the north, the large ones in Uelzen too.
        self.assertEqual([2, 3, 3], [len(s) for s in stops])
        self.assertEqual(set(range(6)), {n for s in stops for n in s})
        new = shapely.union_all([LineString(line) for line in world["loops"][1:]])
        self.assertEqual([], [t for t in world["things"] if new.distance(Point(t[1:3])) < 3])

    def test_halls_from_the_aerial_images_stand(self):
        whole, home = self.map["whole"]["world"], self.map["world"]
        # They come after the houses, because saved games name a house by its number. Only
        # the porch of the changing rooms is younger.
        last = self.map["numbered"] - 1
        halls = whole["buildings"][last - 8:last]
        self.assertGreater(last - 8, len(home["buildings"]))
        for x, y in ((506, 622), (995, 579), (1117, 1329)):
            self.assertTrue([b for b in halls if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"]])
        # What was here is gone in reality.
        self.assertFalse([b for b in whole["buildings"] if b["x"] <= 748 < b["x"] + b["w"] and b["y"] <= 646 < b["y"] + b["h"]])
        for b in halls:
            self.assertFalse([t for t in whole["things"] if b["x"] <= t[1] <= b["x"] + b["w"] and b["y"] <= t[2] <= b["y"] + b["h"] + 1])

    def test_school_keeps_its_buildings_and_can_be_entered(self):
        world = self.map["whole"]["world"]
        buildings = [world["buildings"][int(i)] for i in school.read()["buildings"]]
        self.assertTrue(all(b["look"] == "school" for b in buildings))
        self.assertEqual(len(buildings), len([b for b in world["buildings"] if b.get("look") == "school"]))
        [entrance] = [b for b in buildings if b.get("door")]
        door = Point(entrance["x"] + entrance["door"][0], entrance["y"] + entrance["h"] + 1)
        self.assertTrue(unary_union([g for g, _ in school.yards()]).contains(door))
        way = LineString([(132, 704.5), (140, 704.5), door])
        self.assertEqual([], [t for t in world["things"] if t[0] not in ("car", "bush") and way.distance(Point(t[1:3])) < 0.8])

    def test_rest_areas_lie_on_both_sides_of_the_motorway(self):
        whole = self.map["whole"]
        world, asphalt = whole["world"], whole["edges"][:, LEFT:, 1]
        north, south = map(LineString, world["highway"]["ways"])
        # Each is driven on the right: to the west in the north, to the east in the south.
        self.assertGreater(north.coords[0][0], north.coords[-1][0])
        self.assertLess(south.coords[0][0], south.coords[-1][0])
        toilets = [b for b in world["buildings"] if b.get("look") == "toilets"]
        self.assertEqual(2, len(toilets))
        solid = [t for t in world["things"] if t[0] in ("tree", "spruce", "boulder", "bench", "rest_table", "rest_map", "rest_sign")]
        for rest in world["highway"]["rests"]:
            for into, out in rest["stops"]:
                self.assertEqual(into[-1], out[0])
                way = LineString(into + out[1:])
                self.assertEqual([], [t for t in solid if way.distance(Point(t[1:3])) < 1.5])
                self.assertEqual([], [b for b in toilets if way.distance(shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"])) < 1.5])
                self.assertEqual([], [line for _, line in world["barriers"] if way.distance(LineString(line)) < 1])
                for x, y in into[:-8] + out[8:]:
                    self.assertLess(asphalt[int(y), int(x)], 128, (x, y))

    def test_fire_station_has_a_clear_yard_to_the_street(self):
        whole = self.map["whole"]
        world = whole["world"]
        [b] = [b for b in world["buildings"] if b.get("look") == "fire"]
        self.assertEqual(b, world["buildings"][firehouse.read()["building"]["number"]])
        [place] = [p for p in world["places"] if p["name"].startswith("Löschgruppe")]
        self.assertTrue(b["x"] <= place["x"] <= b["x"] + b["w"] and abs(place["y"] - b["y"] - b["h"]) <= 1)
        yard = firehouse.yard()
        self.assertEqual([], [t for t in world["things"] if yard.contains(Point(t[1:3])) and t[0] not in ("planter", "fire_flag")])
        self.assertEqual([], [line for _, line in world["barriers"] if LineString(line).intersects(yard)])
        # Nothing of the old drive is left, and the yard reaches the lane.
        asphalt = whole["edges"][:, LEFT:, 1]
        self.assertTrue((asphalt[650:666, 145:158] > 128).all())
        self.assertLess(asphalt[673, 141], 128)
        self.assertEqual(build_map.LAND.index("forecourt"), whole["land"][671 * 2, (LEFT + 141) * 2])

    def test_kindergarten_is_fenced_in_and_has_a_free_gate(self):
        world = self.map["whole"]["world"]
        plan = kindergarten.read()
        looks = [world["buildings"][int(i)].get("look") for i in plan["buildings"]]
        self.assertEqual(["kita", "kita", "kita", "parish"], looks)
        for name in (plan["place"]["name"], "Philipp-Nicolai-Haus"):
            [place] = [p for p in world["places"] if p["name"] == name]
            self.assertTrue([b for b in world["buildings"] if b.get("look") in ("kita", "parish") and b["x"] <= place["x"] <= b["x"] + b["w"] and abs(place["y"] - b["y"] - b["h"]) <= 1])
        [fence] = [LineString(line) for kind, line in world["barriers"] if kind == "pencils"]
        start, end = fence.boundary.geoms
        self.assertAlmostEqual(3.6, start.distance(end), 1)
        garden = shapely.Polygon(fence.coords)
        self.assertTrue(all(garden.contains(shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"])) for b in world["buildings"] if b.get("look") == "kita"))
        # Nothing stands in the gate or on the way to the door, and no other fence in the garden.
        way = LineString([(132, 769), (147.5, 769), (147.5, 766.5)])
        self.assertEqual([], [t for t in world["things"] if way.distance(Point(t[1:3])) < 0.9])
        self.assertEqual([], [kind for kind, line in world["barriers"] if kind != "pencils" and garden.buffer(-0.5).intersects(LineString(line))])

    def test_playgrounds_can_be_entered(self):
        world, land = self.map["whole"]["world"], self.map["whole"]["land"]
        ways = [LineString([(771.4, 735.5), (766, 733.6), (757, 732.2)]), LineString([(-134, 691), (-132, 695.4), (-128.4, 701)])]
        for ground, way in zip(playground.read(), ways, strict=True):
            plot, sand = shapely.Polygon(ground["plot"]), unary_union([shapely.Polygon(ring) for ring in ground["sand"]])
            here = [t for t in world["things"] if plot.contains(Point(t[1:3]))]
            self.assertCountEqual(ground["things"], here)
            self.assertIn(ground["place"], world["places"])
            # From the street onto the lawn nothing is in the way.
            self.assertEqual([], [line for _, line in world["barriers"] if way.distance(LineString(line)) < 0.8])
            self.assertEqual([], [t for t in world["things"] if way.distance(Point(t[1:3])) < 1])
            spot = sand.representative_point()
            self.assertEqual(build_map.LAND.index("sand"), land[int(spot.y * 2), int((LEFT + spot.x) * 2)])
            x, y = way.coords[-1]
            self.assertEqual(build_map.LAND.index("grass"), land[int(y * 2), int((LEFT + x) * 2)])

    def test_machine_shed_is_free_in_front(self):
        whole = self.map["whole"]
        world = whole["world"]
        plan = machine_shed.read()
        [b] = [b for b in world["buildings"] if b.get("look") == "shed"]
        self.assertEqual(b, world["buildings"][plan["building"]["number"]])
        self.assertTrue(b["x"] <= 1014 <= b["x"] + b["w"] and b["y"] <= 267 <= b["y"] + b["h"])
        left, top, right, bottom = plan["floor"]
        self.assertTrue(b["x"] < left and right <= b["x"] + b["w"] and b["y"] < top and bottom == b["y"] + b["h"])
        way = shapely.box(left, bottom, right, bottom + 9)
        self.assertEqual([], [t for t in world["things"] if way.contains(Point(t[1:3]))])
        self.assertEqual([], [line for _, line in world["barriers"] if LineString(line).intersects(way)])
        self.assertEqual(build_map.LAND.index("barn"), whole["land"][541, (LEFT + 1020) * 2])

    def test_the_ways_to_both_gates_of_the_large_cowshed_are_free(self):
        whole = self.map["whole"]
        world = whole["world"]
        plan = cow_hall.read()
        [b] = [b for b in world["buildings"] if b.get("look") == "byre"]
        self.assertEqual(b, world["buildings"][plan["building"]["number"]])
        # The place that the owner marked on the map
        self.assertTrue(b["x"] <= 1040.1 <= b["x"] + b["w"] and b["y"] <= 224.2 <= b["y"] + b["h"])
        for left, top, right, bottom in plan["floors"]:
            self.assertEqual(b["y"] + b["h"], bottom)
            self.assertEqual(build_map.LAND.index("barn"), whole["land"][bottom * 2 - 1, (LEFT + left + 2) * 2])
            way = shapely.box(left - 4, top, right + 4, bottom + 5)
            self.assertEqual([], [t for t in world["things"] if way.contains(Point(t[1:3]))])
            self.assertEqual([], [line for _, line in world["barriers"] if LineString(line).intersects(way)])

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
        self.assertEqual([], missing)

    def test_estate_keeps_its_lanes_free(self):
        lanes = unary_union([g.buffer(build_map.ROADS[p["class"]][1] / 2) for g, p in build_map.load("segment") if p["class"] in build_map.ROADS])
        x0, y0, x1, y1 = estate.plan()["frame"]
        cars = [t for t in self.map["world"]["things"] if t[0] == "car" and x0 <= t[1] < x1 and y0 <= t[2] < y1]
        self.assertGreater(len(cars), 200)
        self.assertEqual([], [t for t in cars if shapely.box(t[1] - 0.9, t[2] - 3, t[1] + 0.9, t[2]).intersects(lanes)])

    def test_estate_goods_stand_beside_the_halls(self):
        halls = unary_union([shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in estate.halls(self.map["world"]["buildings"])])
        self.assertEqual([], [t for t in estate.plan()["things"] if halls.buffer(-0.5).contains(Point(t[1], t[2]))])

    def test_streets_are_free_of_obstacles(self):
        road = np.isin(self.map["ground"], list(build_map.ROAD))
        self.assertFalse((road & self.map["taken"]).any())
        for b in self.map["world"]["buildings"]:
            self.assertFalse(road[b["y"]:b["y"] + b["h"], b["x"]:b["x"] + b["w"]].any(), b)
        firm = [t for t in self.map["world"]["things"] if t[0] not in ("bush", "reeds", "car")]
        self.assertEqual([], [t for t in firm if road[int(t[2] - 0.1), int(t[1])]])
        for kind, line in self.map["world"]["barriers"]:
            if kind in ("boards", "tape", "site_fence"):
                continue  # They are there to close a street.
            if kind == "parapet":
                continue  # Closer than a square metre can tell; test_bridges_have_two_sides_beside_the_way measures them.
            for a, b in zip(line, line[1:]):
                for t in np.linspace(0, 1, 9):
                    x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                    self.assertFalse(road[int(y), int(x)], (kind, a, b))

    def test_every_way_out_of_the_map_is_closed(self):
        closed = self.map["world"]["closures"]
        self.assertGreater(len(closed), 12)
        for g, p in build_map.load("segment"):
            if p["subtype"] != "road" or p["class"] == "motorway" or not p.get("name"):
                continue
            # In the west the map goes on.
            q = g.intersection(LineString([(0, 0), (WIDTH, 0), (WIDTH, HEIGHT), (0, HEIGHT)]))
            for end in getattr(q, "geoms", [q]):
                if not end.is_empty:
                    self.assertLess(min(math.dist((end.x, end.y), c[:2]) for c in closed), 32, (p["name"], end))

    def test_manholes_lie_in_the_streets(self):
        paved = unary_union([g.buffer(build_map.ROADS[p["class"]][1] / 2) for g, p in build_map.load("segment")
                             if p["subtype"] == "road" and p["class"] in build_map.PAVED])
        covers = self.map["world"]["manholes"]
        self.assertGreater(len(covers), 100)
        for n, (x, y) in enumerate(covers):
            self.assertGreater(paved.boundary.distance(Point(x, y)), 1, (x, y))
            self.assertTrue(all(math.dist((x, y), other) > 20 for other in covers[:n]), (x, y))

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

    def test_signs_stand_beside_the_street(self):
        world, edges = self.map["world"], self.map["edges"]
        signs = [t for t in world["things"] + world["works"] if t[0] in SIGNS]
        self.assertGreater(len(signs), 150)
        over = narrow = 0
        for t in signs:
            w, h = size_of(t)
            row = [int(x) for x in np.arange(t[1] - w / 2, t[1] + w / 2, 0.25)] + [int(t[1] + w / 2)]
            y = int(t[2] - 0.1)
            self.assertGreater(edges[y, int(t[1]), 1:].min(), 118, t)  # 128 is the edge of the street, 20 are a metre.
            self.assertGreater(edges[y, row, 0].min(), 118, t)  # Nor in the water
            narrow += edges[y, row, 1:].min() <= 118
            over += t[0] != "bus_stop" and (edges[int(t[2] - h / 2), row, 1] < 118).any()
        self.assertLess(narrow, 8)  # Where there is no room for the whole width, the post stands beside the street.
        self.assertLess(over, 12)  # At some junctions there is no room for the board.

    def test_lamps_and_traffic_signs_stand_behind_the_pavement(self):
        world, edges, slabs = self.map["world"], self.map["edges"], part("walks.png").astype(int)
        for kinds, allowed in ((("street_lamp",), 6), ([k for k in SIGNS if k not in LOOSE and k not in ("street_sign", "direction_sign")], 6)):
            posts = [t for t in world["things"] if t[0] in kinds]
            self.assertGreater(len(posts), 90)
            inside = [t for t in posts if slabs[int(t[2]), int(t[1])] < 118 and edges[int(t[2]), int(t[1]), 1] > 128]
            self.assertLessEqual(len(inside), allowed, inside)
            far = [t for t in posts if edges[int(t[2]), int(t[1]), 1:].min() > 128 + 20 * 4.5]
            self.assertLessEqual(len(far), allowed, far)

    def test_no_lamps_where_the_real_street_has_none(self):
        lamps = [t[1:3] for t in self.map["world"]["things"] if t[0] == "street_lamp"]
        for x, y, far in UNLIT:
            self.assertGreater(min(math.dist(t, (x, y)) for t in lamps), far)

    def test_signs_do_not_stand_in_gardens(self):
        world = self.map["world"]
        warns = [t for t in world["things"] if t[0] == "right_first"]
        self.assertLess(min(math.dist(t[1:3], (692, 561)) for t in warns), 2)  # Heerener Straße, where the owner saw one in a garden
        streets = [LineString(line) for lines in world["streets"].values() for line in lines if len(line) > 1]
        gardens = [LineString(line) for kind, line in world["barriers"] if kind in GARDEN]
        lost = []
        for t in world["things"]:
            if t[0] in ("give_way", "priority", "zone30", "right_first", "walkers", "children", "limit30", "limit50", "limit70", "stop_sign"):
                at = Point(t[1], t[2] - 0.3)
                line = min(streets, key=at.distance)
                way = LineString([at, line.interpolate(line.project(at))])
                lost += [t for g in gardens if g.crosses(way)]
        self.assertEqual([], lost)

    def test_trees_do_not_hide_traffic_signs(self):
        things = self.map["world"]["things"]
        trees = [t for t in things if t[0] in PLANTS]
        hidden = [t for t in things if t[0] in ROAD_SIGNS for o in trees if abs(o[1] - t[1]) < 4 and 0 < o[2] - t[2] < 6]
        self.assertEqual([], hidden)

    def test_doors_are_free_and_have_a_path(self):
        world, taken = self.map["world"], self.map["taken"]
        walks = part("walks.png")
        lonely = 0
        for b in world["buildings"]:
            if b["form"] != "haus" or b.get("wing"):
                continue
            for door in build_map.doors_of(b):
                x, y = b["x"] + door, b["y"] + b["h"]
                if not (1 < x < WIDTH - 1 and y < HEIGHT - 4):
                    continue
                self.assertFalse(taken[y, int(x)], b)
                self.assertEqual([], [t for t in world["things"] if abs(t[1] - x) < 0.9 and 0 < t[2] - y < 2.5], b)
                lonely += walks[y:y + 3, int(x) - 1:int(x) + 2].min() > 128 and self.map["ground"][y, int(x)] == build_map.G["lawn"]
        self.assertLess(lonely, 10)

    def test_gates_of_the_farm_are_free(self):
        world = self.map["world"]
        barns = [b for b in world["buildings"] if b.get("look") and b.get("door")]
        self.assertTrue(barns)
        for b in barns:
            for door in b["door"]:
                x, y = b["x"] + door, b["y"] + b["h"]
                self.assertEqual([], [t for t in world["things"] if abs(t[1] - x) < 2.5 and 0 <= t[2] - y < 4], b)

    def test_hen_house_has_a_run_to_walk_into(self):
        world, plan = self.map["whole"]["world"], henhouse.read()
        b = world["buildings"][plan["number"]]
        self.assertEqual(("hens", 826, 626), (b["look"], b["x"], b["y"]))
        # The small hen house in the garden is gone, the one in Uelzen stays.
        self.assertEqual([-98], [t[1] for t in world["things"] if t[0] == "hen_house"])
        run = shapely.Polygon(plan["run"])
        self.assertTrue(run.contains(Point(plan["grain"])))
        own = {tuple(t) for t in map(tuple, plan["things"])}
        self.assertEqual([], [t for t in world["things"] if run.contains(Point(t[1:3])) and tuple(t) not in own])
        # The fence has one gap, at the gate.
        fence = unary_union([LineString(line) for line in plan["fence"]] + [shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"])])
        open_ = run.exterior.difference(fence.buffer(0.15))
        gap, *more = [g for g in getattr(open_, "geoms", [open_])]
        self.assertEqual([], more)
        self.assertTrue(1.4 < gap.length < 2.2)
        self.assertLess(gap.distance(Point([t[1:3] for t in plan["things"] if t[0] == "hen_gate"][0])), 0.3)

    def test_supermarket_keeps_the_numbers_of_the_houses(self):
        world, plan = self.map["whole"]["world"], market.read()
        first = next(i for i, b in enumerate(world["buildings"]) if b.get("look") == "market")
        hall = plan["buildings"].index(next(p for p in plan["buildings"] if p.get("shop")))
        own = world["buildings"][first - hall:first - hall + len(plan["buildings"])]
        self.assertEqual([[p[k] for k in "xywh"] for p in plan["buildings"]], [[b[k] for k in "xywh"] for b in own])
        self.assertEqual([8], [b["shop"] for b in own if b.get("shop")])
        boxes = shapely.union_all([market.box(b) for b in own])
        self.assertEqual([], [t for t in world["things"] if boxes.contains(Point(t[1:3]))])
        others = [b for b in world["buildings"] if b not in own]
        self.assertEqual([], [b for b in others if market.box(b).intersection(boxes).area > 0])

    def test_vending_machines_do_not_hide_each_other(self):
        machines = [t for t in self.map["world"]["things"] if t[0] == "vending_machine"]
        self.assertEqual(2, len(machines))
        (_, x0, y0), (_, x1, y1) = machines
        self.assertGreater(abs(x0 - x1), 2.25)  # as wide as the picture
        self.assertEqual(y0, y1)

    def test_only_places_beside_a_way_are_near_it(self):
        way = LineString([(20, 20), (60, 60)])
        field = build_map.edge_field([(way, 1.0)])
        self.assertEqual(field[59, 21], 255)  # In the rectangle around the way, but far from it
        self.assertAlmostEqual((field[40, 44] - 128) / 20, 4 / math.sqrt(2) - 1, delta=0.1)

    def test_houses_have_bins_and_decoration_that_leave_the_ways_free(self):
        world, ground, walks = self.map["world"], self.map["ground"], part("walks.png").astype(int)
        wide = {"bins": 4, "bins_three": 3, "bins_two": 2, "bin_shed": 4}
        bins = [t for t in world["things"] if t[0] in wide]
        houses = [b for b in world["buildings"] if b["form"] == "haus" and not b.get("wing")]
        served = [b for b in houses if any(b["x"] - 6 < t[1] < b["x"] + b["w"] + 6 and b["y"] - 3 < t[2] < b["y"] + b["h"] + 3 for t in bins)]
        self.assertGreater(len(served), len(houses) * 0.7)
        decoration = [t for t in world["things"] if t[0] in build_map.DECORATION]
        self.assertEqual(set(build_map.DECORATION), {t[0] for t in decoration})
        # What stood in the yard of the school is gone in the whole map.
        left = [t for t in self.map["whole"]["world"]["things"] if t[1] >= 0]
        bins, decoration = ([t for t in some if t in left] for some in (bins, decoration))
        self.assertGreater(len(bins) + len(decoration), 500)
        doors = [(b["x"] + d, b["y"] + b["h"]) for b in houses for d in build_map.doors_of(b)]
        for t in bins + decoration:
            half = (wide.get(t[0]) or build_map.DECORATION[t[0]][1]) / 2
            for x in np.arange(t[1] - half + 0.1, t[1] + half, 0.5):
                spot = int(t[2] - 0.1), int(x)
                self.assertNotIn(int(ground[spot]), build_map.ROAD | {build_map.G["sidewalk"], build_map.G["path"], build_map.G["water"]}, t)
                self.assertGreater(walks[spot], 128, t)  # Neither on a path to a door nor on a drive
            self.assertFalse([d for d in doors if abs(d[0] - t[1]) < half + 0.5 and 0 < t[2] - d[1] < 2], t)

    def test_garages_and_gardens_are_on_the_right_side(self):
        world, taken = self.map["world"], self.map["taken"]
        # South of Heggeweg all drives lead north to the street; the aerial images show gardens in the south.
        row = [b for b in world["buildings"] if 770 < b["x"] < 910 and 1370 < b["y"] < 1390 and not (b["form"] == "haus" and b.get("wing"))]
        self.assertGreater(len(row), 20)
        self.assertEqual([], [b for b in row if not b.get("back")])
        walks = part("walks.png")
        for b in world["buildings"]:
            for t in world["things"]:
                if t[0] == "car" and b["form"] == "garage" and b.get("back"):
                    self.assertFalse(b["x"] < t[1] < b["x"] + b["w"] and 0 < t[2] - b["y"] - b["h"] < 8, (b, t))
        self.assertTrue((walks[1402:1412, 780:900] > 128).all())  # No paths and drives in the gardens.

        # Nobody is shut in or out: every terrace door can be reached from the start.
        start = world["start"]
        seen = build_map.on_foot((start["x"], start["y"]), taken, world["barriers"])
        lost = [g for g in self.map["gardens"] for d in g["doors"] if g["y0"] + 2 < HEIGHT and not seen[g["y0"]:g["y0"] + 3, int(d)].any()]
        self.assertEqual([], lost)

    def test_hill_has_a_lookout_that_one_can_reach(self):
        world = self.map["world"]
        [(_, x, y, names)] = [t for t in world["things"] if t[0] == "summit"]
        self.assertEqual("Mühlhauser Berg", names[0])
        metres = build_map.heights()
        self.assertGreater(metres[y, x], metres[max(0, y - 160):y + 160, max(0, x - 160):x + 160].max() - 2)
        self.assertIn(f"{metres[y, x]:.0f} m", names[1])
        start = world["start"]
        self.assertTrue(build_map.on_foot((start["x"], start["y"]), self.map["taken"], world["barriers"])[y + 2, x])

    def test_storks_have_a_nest_on_a_meadow(self):
        [(_, x, y)] = [t for t in self.map["world"]["things"] if t[0] == "stork_nest"]
        self.assertTrue((self.map["ground"][y - 3:y + 4, x - 3:x + 4] == build_map.G["meadow"]).all())
        self.assertLess(math.dist((x, y), (self.map["world"]["start"]["x"], self.map["world"]["start"]["y"])), 400)

    def test_turning_circles_are_round(self):
        for x, y, r in build_map.islands():
            ground = self.map["ground"]
            for t in np.arange(0, math.tau, 0.3):
                on = lambda d: ground[int(y + d * math.sin(t)), int(x + d * math.cos(t))]
                self.assertEqual(build_map.G["lawn"], on(r - 1.5))
                self.assertIn(on(r + 2), build_map.ROAD)
            self.assertGreater(len([t for t in self.map["world"]["things"] if math.dist(t[1:3], (x, y)) < r]), 4)

    def test_fences_do_not_cross(self):
        lines = [LineString(line) for _, line in self.map["world"]["barriers"]]
        tree = shapely.STRtree(lines)
        self.assertEqual([], [line.wkt for i, line in enumerate(lines) for j in tree.query(line) if i < j and line.crosses(lines[j])])

    def test_openings_are_free(self):
        lines = [LineString(line) for kind, line in self.map["whole"]["world"]["barriers"] if kind in openings.KINDS]
        for x, y, r in openings.read():
            self.assertEqual([], [line.wkt for line in lines if line.distance(Point(x, y)) < r - 0.2], (x, y))

    def test_traffic_lights_take_turns(self):
        lights = [t for t in self.map["world"]["things"] if t[0] == "traffic_light"]
        # The railway bridge has one on each side, the junction with the Werler Straße seven.
        bridge = sorted((t for t in lights if t[1] > 700), key=lambda t: t[2])
        self.assertEqual([0, 1], [t[3] for t in bridge])
        self.assertEqual([0, 0, 0, 1, 1, 1, 1], sorted(t[3] for t in lights if t[1] < 100))

    def test_player_starts_on_a_pavement(self):
        start = self.map["world"]["start"]
        self.assertEqual(build_map.G["sidewalk"], self.map["ground"][start["y"], start["x"]])

    def test_fence_of_the_sports_ground_stands_free(self):
        world = self.map["whole"]["world"]
        walls = unary_union([shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in world["buildings"]])
        for line in map(LineString, sports.read()["fence"]):
            self.assertLess(line.intersection(walls).length, 0.1)
            self.assertEqual([], [t for t in world["things"] if t[0] in ("tree", "spruce", "bush") and line.distance(Point(t[1:3])) < 1])

    def test_no_trees_on_sports_grounds(self):
        pitch = self.map["ground"] == build_map.G["pitch"]
        self.assertEqual([], [t for t in self.map["world"]["things"] if pitch[int(t[2]) - 1:int(t[2]) + 1, int(t[1])].all()])

    def test_football_pitches_have_goals(self):
        world = self.map["world"]
        grounds = [p for p in world["pitches"] if p[0] == "soccer"]
        self.assertEqual(2 * len(grounds), len(world["goals"]))
        solid = [Point(t[1], t[2]) for t in world["things"]] + [LineString(line) for _, line in world["barriers"]]
        for x, y, u, v in world["goals"]:
            self.assertTrue(any(abs(math.dist((x, y), p[1:3]) - p[5] / 2 + 1.25) < 0.1 for p in grounds))
            box = LineString([(x, y), (x + 2 * u, y + 2 * v)]).buffer(3.7, cap_style="flat")
            self.assertEqual([], [o.wkt for o in solid if o.intersects(box)])
            self.assertFalse(self.map["taken"][int(y), int(x)])

    def test_bridges_have_two_sides_beside_the_way(self):
        rails = [LineString(line) for kind, line in self.map["world"]["barriers"] if kind in ("handrail", "parapet")]
        self.assertGreater(len(rails), 3)
        self.assertEqual(0, len(rails) % 2)
        ways = unary_union([g.buffer(build_map.ROADS[p["class"]][1] / 2) for g, p in build_map.load("segment")
                            if p["subtype"] == "road" and p["class"] in build_map.ROADS])
        for rail in rails:
            self.assertFalse(rail.intersects(ways), rail.wkt)
            self.assertTrue(any(line.distance(rail) < 1.5 for line, _ in build_map.streams()), rail.wkt)

    def test_ways_by_hand(self):
        world, ground, edges = self.map["world"], self.map["ground"], self.map["edges"]
        ways = build_map.added_ways()
        self.assertTrue(ways)
        for way, _ in ways:
            at = [way.interpolate(d) for d in range(0, int(way.length))]
            # Dirt all the way, and planks where the water is.
            self.assertTrue(all(edges[int(q.y), int(q.x), 2] <= 128 for q in at))
            self.assertIn(build_map.G["planks"], {int(ground[int(q.y), int(q.x)]) for q in at})
            self.assertEqual([], [t for t in world["things"] if way.distance(Point(t[1], t[2])) < 1.5])
        # The field track south of the Uelzener Dorfstraße is gone.
        self.assertGreater(int(edges[1025, 91, 2]), 128 + 20)
        self.assertFalse(np.isin(ground[920:1090, 80:100], list(build_map.ROAD)).any())

    def test_walls_of_bridges_stand_right_beside_the_street(self):
        edges, walks = self.map["edges"], self.map["slabs"]
        walls = [LineString(line) for kind, line in self.map["world"]["barriers"] if kind == "parapet"]
        self.assertGreater(len(walls), 5)
        for wall in walls:
            x, y = wall.centroid.coords[0]
            street = min(edges[int(y), int(x), 1], walks[int(y), int(x)])
            self.assertLess((int(street) - 128) / 20, 1.5, wall.wkt)

    def test_gates_stand_clear_of_the_rails(self):
        world = self.map["world"]
        rails = [LineString(t) for t in world["rails"]]
        for x, y, way, long, *_ in world["gates"]:
            picture = LineString([(x, y), (x, y - 5.5)])
            self.assertGreater(min(r.distance(picture) for r in rails), 1.4, (x, y))
            if way == 2:
                arm = LineString([(x, y), (x, y + long - 2)])
                self.assertGreater(min(r.distance(arm) for r in rails), 2.5, (x, y))

    def test_boxes_leave_the_pavement_free(self):
        edges, walks = self.map["edges"], self.map["slabs"]
        boxes = [t for t in self.map["world"]["things"] if t[0] in ("cabinet", "letterbox")]
        self.assertGreater(len(boxes), 15)
        for kind, x, y in boxes:
            ways = min(edges[int(y - 0.3), int(x), 1:].min(), walks[int(y - 0.3), int(x)])
            self.assertGreaterEqual(ways, 128, (kind, x, y))

    def test_houses_leave_the_pavement_free(self):
        # A house may touch the pavement, but no corner of it may reach over its edge.
        for part in (self.map, self.map["west"], self.map["town"]):
            paved, streets = part["pavement"]
            for b in part["world"]["buildings"]:
                x, y, w, h = b["x"], b["y"], b["w"], b["h"]
                above = shapely.box(x, y, x + w, y + h).intersection(paved)
                if above.area <= 0.03:
                    continue
                # Within the old walls the houses stand right at the lanes, which are narrower than the pictures.
                if part is self.map["town"] and oldtown.wall().intersects(shapely.box(x, y, x + w, y + h)):
                    continue
                # Outside the village the streets have no pavement.
                rows, columns = np.nonzero(streets[y:y + h, x:x + w])
                squares = shapely.box(columns + x, rows + y, columns + x + 1, rows + y + 1)
                self.assertLess(shapely.area(shapely.intersection(squares, paved)).sum(), 0.1, b)

    def test_the_game_starts_beside_the_first_car(self):
        # The car stands where frontend/src/vehicles/parked.ts puts it and is 4.4 metres long.
        world = self.map["world"]
        car = shapely.box(-0.9, -2.2, 0.9, 2.2)
        car = shapely.transform(car, lambda c: c + (world["car"]["x"] + 3.1, world["car"]["y"] + 1))
        self.assertGreater(car.distance(Point(world["start"]["x"], world["start"]["y"])), 0.5)

    def test_paths_end_at_the_edge_of_a_track(self):
        # The sand runs on along the Mühlpfad, where the paths of the houses and of the village end.
        for x, y in ((771.9, 735.2), (764.3, 752.8), (753.5, 782.4), (782.3, 703.9), (796.3, 673.4)):
            tracks = [(g, build_map.ROADS[p["class"]][1] / 2) for g, p in build_map.load("segment")
                      if p["subtype"] == "road" and build_map.surface_of(p) == "dirt" and g.distance(Point(x, y)) < 6]
            self.assertTrue(tracks)
            for g, half in tracks:
                for d in np.arange(0, g.length, 0.5):
                    q = g.interpolate(d)
                    if math.dist((q.x, q.y), (x, y)) < 5:
                        self.assertGreater(int(self.map["whole"]["slabs"][int(q.y), LEFT + int(q.x)]), 128, (q.x, q.y))

    def test_grass_lies_between_the_cycle_path_and_the_twiete(self):
        for x in range(-85, 15, 5):
            paved = self.map["whole"]["edges"][1300:1330, LEFT + x, 1] < 128
            between = np.nonzero(~paved[np.argmax(paved):])[0]
            strip = next(n for n in range(1, 30) if between[0] + n not in between)
            self.assertGreaterEqual(strip, 2, x)
            self.assertLess(strip, 12, x)

    def test_the_fire_pond_is_fenced_all_round(self):
        plan = build_map.json.loads((build_map.HERE / "source" / "west" / "village.json").read_text())
        water = shapely.Polygon(plan["pond"]["water"])
        rings = [shapely.Polygon(line) for kind, line in self.map["whole"]["world"]["barriers"]
                 if kind == "mesh" and len(line) > 3 and line[0] == line[-1] and shapely.Polygon(line).contains(water)]
        self.assertEqual(len(rings), 1)
        self.assertGreater(rings[0].exterior.distance(water), 0.5)

    def test_the_mine_cart_stands_beside_the_tree_on_the_island(self):
        world = self.map["world"]
        (cart,) = [t for t in world["things"] if t[0] == "mine_cart"]
        (island,) = world["islands"]
        (x0, y0, x1, y1), (north, south) = island["box"], island["passage"]
        on = [t for t in world["things"] if x0 < t[1] < x1 and y0 < t[2] < y1]
        self.assertEqual([t[0] for t in on], ["tree", "mine_cart"])
        # The passage leads between them.
        self.assertLess(on[0][2], north)
        self.assertGreater(cart[2], south)
        self.assertFalse(any(LineString(line).distance(Point(cart[1:3])) < 3 for _, line in world["barriers"]))

    def test_muehlenbach_is_a_stream_with_old_willows(self):
        brook = unary_union([line for line, half in build_map.streams() if half > 1.5])
        self.assertGreater(brook.length, 1000)
        willows = [Point(t[1], t[2]) for t in self.map["world"]["things"] if t[0] == "pollard"]
        self.assertGreater(len(willows), 20)
        self.assertTrue(all(brook.distance(w) < 7 for w in willows))

    def test_christmas_tree_stands_near_the_start(self):
        world = self.map["world"]
        (x, y), start = world["tree"], world["start"]
        self.assertLess(math.dist((x, y), (start["x"], start["y"])), 60)
        self.assertFalse(self.map["taken"][y - 2:y + 3, x - 2:x + 3].any())

    def test_streams_begin_somewhere(self):
        ends = build_map.loose_ends()
        self.assertGreater(len(ends), 3)
        springs = [Point(t[1:3]) for t in self.map["world"]["things"] if t[0] == "spring"]
        walls = [LineString(line[1:3]) for kind, line in self.map["world"]["barriers"] if kind == "culvert"]
        for kind, x, y, *_ in ends:
            self.assertTrue(any(o.distance(Point(x, y)) < (3 if kind == "spring" else 0.1) for o in (springs if kind == "spring" else walls)), (x, y))

    def test_pipes_leave_the_paths_free(self):
        walls = [LineString(line) for kind, line in self.map["world"]["barriers"] if kind == "culvert"]
        self.assertGreater(len(walls), 3)
        ways = [g for g, p in build_map.load("segment") if p["subtype"] == "road" and p["class"] in build_map.ROADS]
        houses = [shapely.box(b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in self.map["world"]["buildings"]]
        for wall in walls:
            self.assertGreater(min(wall.distance(way) for way in ways), 0.8, wall.wkt)
            self.assertGreater(min(wall.distance(house) for house in houses), 1.5, wall.wkt)

    def test_nothing_stands_on_the_railway(self):
        rails = [LineString(r) for r in self.map["world"]["rails"]]
        self.assertEqual([], [t for t in self.map["world"]["things"] if min(r.distance(Point(t[1], t[2])) for r in rails) < 3])

    def test_photographed_houses_have_their_real_look(self):
        buildings = self.map["world"]["buildings"]
        for front in build_map.json.loads((build_map.HERE / "source" / "fronts.json").read_text())["fronts"]:
            x, y = front.pop("at")
            [house] = [b for b in buildings if b["x"] <= x < b["x"] + b["w"] and b["y"] <= y < b["y"] + b["h"]]
            self.assertEqual(front, {k: house.get(k) for k in front})
            self.assertTrue(house["floors"] > 1 or "upper" not in house, house)
            self.assertTrue(house["ridge"] == "front" or "gable" not in house, house)

    def test_shelter_stands_on_the_pavement(self):
        [(_, x, y)] = [t for t in self.map["world"]["things"] if t[0] == "wooden_shelter"]
        self.assertEqual({build_map.G["sidewalk"]}, {int(self.map["ground"][int(y - 0.1), int(x + d)]) for d in (-1.2, 0, 1.2)})

    def test_roofs_follow_the_aerial_images(self):
        seen = build_map.aerial_facts()
        eye = build_map.json.loads((build_map.HERE / "source" / "aerial_by_eye.json").read_text())
        known = {p["osm"].split("@")[0] for _, p in build_map.load("building")}
        self.assertLessEqual(set(eye["roofs"]) | set(eye["solar"]), known)
        self.assertLessEqual(set(eye["roofs"].values()), {"anthrazit", "grau", "hell", "rot", "braun", "gruen"})
        self.assertEqual(eye["roofs"], {k: seen["roofs"][k] for k in eye["roofs"]})
        self.assertGreater(sum("solar" in b for b in self.map["world"]["buildings"]), 110)

    def test_streets_follow_the_street_photos(self):
        world, ground = self.map["world"], self.map["ground"]
        names = {name: shapely.MultiLineString([LineString(line) for line in lines]) for name, lines in world["streets"].items()}
        tarred = shapely.union_all([LineString(line) for _, line in world["tarred"]])
        self.assertLess(tarred.distance(Point(535, 660)), 8)  # Bruchstraße
        self.assertGreater(tarred.distance(Point(811, 1320)), 50)  # Nobody took photos in the Heggeweg.
        for x0, y0, x1, y1, half, dash in world["marks"]:  # White lines lie on the street.
            self.assertIn(int(ground[int((y0 + y1) / 2), int((x0 + x1) / 2)]), build_map.ROAD, (x0, y0))
        broken = [Point(m[0], m[1]) for m in world["marks"] if m[5]]
        self.assertGreater(len(broken), 20)
        bare = shapely.union_all([LineString(line) for line in world["throughRoads"]])
        self.assertGreater(bare.distance(names["Heerener Straße"].interpolate(names["Heerener Straße"].project(Point(800, 640)))), 50)

    def test_signs_and_gardens_follow_the_street_photos(self):
        world = self.map["world"]
        kinds = [t[0] for t in world["things"]]
        for kind, count in (("limit70", 11), ("no_stopping", 2), ("right_first", 3), ("stop_sign", 1), ("children", 1)):
            self.assertEqual(count, kinds.count(kind), kind)
        crossroads = [t for t in world["things"] if t[0] == "traffic_light" and math.dist(t[1:3], (49, 1490)) < 30]
        self.assertEqual(7, len(crossroads))
        hedges = shapely.union_all([LineString(line) for kind, line in world["barriers"] if kind == "hedge"])
        self.assertLess(hedges.distance(Point(640, 578)), 6)
        self.assertGreaterEqual(sum("balcony" in b and b["floors"] > 1 for b in world["buildings"]), 5)

    def test_roadside_follows_the_street_photos(self):
        world, ground = self.map["world"], self.map["ground"]
        kinds = {kind for kind, _ in world["barriers"]}
        self.assertLessEqual({"guard_rail", "pipe_rail"}, kinds)
        poles = [t[1:3] for t in world["things"] if t[0] == "wooden_pole"]
        self.assertGreater(len(poles), 12)
        spots = poles + [p for kind, line in world["barriers"] if kind == "pipe_rail" for p in line]
        self.assertFalse([p for p in spots if int(ground[int(p[1]), int(p[0])]) in build_map.ROAD])
        for x, y in poles:  # None stands in front of a house.
            self.assertFalse([b for b in world["buildings"] if b["x"] - 1 < x < b["x"] + b["w"] + 1 and 0 < y - b["y"] - b["h"] < 8])
        self.assertEqual(3, sum(t[0] == "direction_sign" for t in world["things"]))

    def test_avenues_line_the_country_roads(self):
        world = self.map["world"]
        trees = shapely.STRtree([Point(t[1:3]) for t in world["things"] if t[0] == "tree"])
        roads = {name: shapely.MultiLineString([LineString(line) for line in lines]) for name, lines in world["streets"].items()}
        # The Mühlhauser Berg has its trees in the south, the Uelzener Dorfstraße too.
        for name, x0, x1, count in (("Mühlhauser Berg", 1040, 1790, 30), ("Uelzener Dorfstraße", 110, 290, 14)):
            part = shapely.clip_by_rect(roads[name], x0, 0, x1, HEIGHT)
            self.assertGreater(len(trees.query(part, "dwithin", 9)), count, name)
        part = shapely.clip_by_rect(roads["Nordlünerner Straße"], 1800, 360, 2000, 1340)
        self.assertGreater(len(trees.query(part, "dwithin", 9)), 45)
        for line in map(LineString, world["edged"]):
            self.assertLess(min(r.distance(line.interpolate(0.5, normalized=True)) for r in roads.values()), 1)
            self.assertEqual([], [t for t in world["things"] if t[0] == "street_lamp" and line.distance(Point(t[1:3])) < 9])

    def test_heights(self):
        image = part("height.png").astype(float)
        height = build_map.LOW + image[..., 0] + image[..., 1] / 256
        self.assertEqual((HEIGHT // 4 + 1, WIDTH // 4 + 1), height.shape)
        # The village lies in a hollow between the Hellweg in the south and the hill in the east.
        self.assertGreater(height[VILLAGE // 4].mean(), height[0].mean() + 25)
        self.assertLess(abs(np.diff(height, axis=0)).max(), 2)

    def test_dam_stands_above_the_valley_and_can_be_crossed(self):
        dam = build_map.dam()
        x, y = dam.representative_point().coords[0]
        metres = self.metres()
        around = [metres[int(y + d) // 4, int(x) // 4] for d in (-60, 60)]
        self.assertGreater(metres[int(y) // 4, int(x) // 4], min(around) + 3)
        self.assertTrue(self.walked()[int(y) - 6:int(y) + 7, int(x) - 6:int(x) + 7].any())

    def test_motorway_is_shut_off_and_can_be_passed_below(self):
        ground, world = self.map["ground"], self.map["world"]
        walked = self.walked()
        for _, line in world["motorway"]:
            for x, y in line:
                if 4 < x < WIDTH - 4 and 4 < y < HEIGHT - 4:
                    self.assertIn(ground[int(y), int(x)], build_map.ROAD)
        self.assertEqual(3, len(world["viaducts"]))
        # South of the motorway one gets only below its viaducts.
        self.assertTrue(walked[HEIGHT - 40:HEIGHT - 10].any())
        decks = unary_union([shapely.Polygon([*a, *reversed(b)]).buffer(1) for a, b in world["viaducts"]])
        firm = [t for t in world["things"] if t[0] in ("tree", "spruce", "pine", "birch") and decks.contains(Point(t[1], t[2]))]
        self.assertEqual([], firm)

    def test_gut_bimberg_can_be_reached(self):
        walked = self.walked()
        self.assertTrue(walked[2030:2040, 1155:1170].all())
        for kind, x, y in build_map.valley()["animals"]:
            self.assertFalse(self.map["taken"][y, x], (kind, x, y))

    def test_lake_can_be_reached_by_car_and_walked_around(self):
        world, ground = self.map["world"], self.map["ground"]
        # Cars with trailers get to the upper end of the slipway.
        [[x, y, w, _]] = world["slipways"]
        self.assertTrue(self.map["seen"][int(y) - 2, int(x + w / 2)])
        lake = build_map.shapely.Polygon(build_map.east()["lake"])
        way = LineString(lake.buffer(build_map.east()["path"]).exterior.coords)
        for at in range(0, int(way.length), 3):
            q = way.interpolate(at)
            near = ground[int(q.y) - 1:int(q.y) + 2, int(q.x) - 1:int(q.x) + 2]
            self.assertTrue(np.isin(near, [build_map.G[n] for n in ("path", "track", "asphalt")]).any(), (q.x, q.y))
        # Boats and those who swim have room beside the jetty and the slipway.
        for x, y, w, h in world["slipways"] + world["jetties"]:
            for t in world["things"]:
                if t[0] in ("reeds", "willow"):
                    self.assertFalse(x - 8 < t[1] < x + w + 8 and y - 8 < t[2] < y + h + 8, t)

    def test_new_tracks_are_free(self):
        world = self.map["world"]
        for line in map(LineString, world["rails"][2:5]):
            for t in world["things"]:
                self.assertGreater(line.distance(Point(t[1:3])), 3.5, t)
            for kind, fence in world["barriers"]:
                self.assertGreater(line.distance(LineString(fence)), 3, kind)

    def test_stations_can_be_reached_on_foot_and_by_car(self):
        for name in build_map.STATIONS:
            with self.subTest(name):
                self.check_station(build_map.station(name))

    def check_station(self, plan):
        world = self.map["world"]
        slabs = part("walks.png")
        paved = self.map["edges"][..., 1] < 128
        for x0, y0, x1, y1, side, depth, *_ in world["platforms"]:
            for t in (0.05, 0.5, 0.95):
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + side * (2 + depth / 2)
                self.assertLess(slabs[int(y), int(x)], 128)
                self.assertFalse(any(b["x"] <= x <= b["x"] + b["w"] and b["y"] <= y <= b["y"] + b["h"] for b in world["buildings"]))
        left, top, right, bottom = plan["road"]
        inside = slice(int(left) + 2, int(right) - 2)
        self.assertTrue(paved[int((top + bottom) / 2), inside].all())
        self.assertIn(plan["building"], world["buildings"])

    def test_building_site_keeps_the_place_of_luenern(self):
        x0, y0, x1, y1 = build_map.site().bounds
        inside = lambda x, y: x0 + 20 < x < x1 and y0 < y < y1 - 200
        self.assertEqual([], [b for b in self.map["world"]["buildings"] if inside(b["x"], b["y"]) and b["x"] > 2110])
        self.assertGreater(len([t for t in self.map["world"]["works"] if t[0] in ("shell_house", "scaffold_house")]), 5)

    def test_through_tracks_come_first(self):
        rails = self.map["world"]["rails"]
        self.assertEqual([True, True], [abs(r[0][0] - r[-1][0]) > WIDTH for r in rails[:2]])
        self.assertFalse(any(abs(r[0][0] - r[-1][0]) > WIDTH for r in rails[2:]))

    def metres(self):
        image = part("height.png").astype(float)
        return build_map.LOW + image[..., 0] + image[..., 1] / 256

    def walked(self):
        """Every square metre that can be reached on foot from the start."""
        world = self.map["world"]
        return build_map.on_foot((world["start"]["x"], world["start"]["y"]), self.map["taken"], world["barriers"])

    def test_parked_cars_leave_the_streets_free(self):
        streets = [g.buffer(build_map.ROADS[p["class"]][1] / 2) for g, p in build_map.load("segment")
                   if p["subtype"] == "road" and p["class"] in build_map.PAVED | {"service"}]
        cars = [Point(t[1], t[2] - 2) for t in self.map["world"]["things"] if t[0] == "car"]
        self.assertTrue(cars)
        self.assertEqual([], [c.wkt for c in cars if any(s.contains(c) for s in streets)])


if __name__ == "__main__":
    unittest.main()
