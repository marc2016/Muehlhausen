# Map of Mühlhausen

Builds the map of the game from OpenStreetMap, aerial images and height data. The finished map is in
[`frontend/public/map/`](../../frontend/public/map); the scripts are only needed to change it.

```bash
pip install -r tools/map/requirements.txt
python3 tools/map/build_map.py                  # build the map from the stored data
python3 -m unittest discover tools/map          # check it
(cd frontend && npm ci)                         # once, for the preview
python3 tools/map/preview.py /tmp/preview       # look at it, on foot and by car, in all seasons
python3 -m http.server -d /tmp/preview 8000     # then open http://localhost:8000
python3 tools/map/fetch_osm.py                  # only to get newer OpenStreetMap data
python3 tools/map/fetch_height.py               # only to get the heights again
python3 tools/map/read_aerial.py <folder>       # only to read newer aerial images
```

The aerial images are not in the repository. They come from the map service of North
Rhine-Westphalia (`https://www.wms.nrw.de/geobasis/wms_nw_dop`, layer `nw_dop_rgb`), as four
pictures `nw.jpg`, `no.jpg`, `sw.jpg` and `so.jpg` that together cover 411660 to 413100 east and
5710180 to 5711750 north in EPSG:25832.

The game draws the map with the code in [`frontend/src/map/`](../../frontend/src/map); the preview
uses the same code and adds a car, an overview and the seasons.

To show another part of the village, change `area.py`, download the data and build again.

## The west with Uelzen

The map has three parts. `area.py` describes Mühlhausen, `area_west.py` the 960 metres west of it, with
Uelzen, and `area_town.py` the town of Unna. `build_map.py` builds each part on its own, all at the same time, and `join.py` sews them together at
the old rim. So a change in one part moves nothing in the other. The origin of the map is the top left corner of
Mühlhausen; places in the west have a negative `x`, also in the files in `source/` that are written by hand, unless
their note says otherwise. The data of the west lie in `source/west/`, and these scripts fetch them when they get
`west` as an argument: `fetch_osm.py`, `fetch_height.py` and `read_aerial.py`.

`source/west/fronts.json` holds the looks of houses in Uelzen and the wall against the noise of the railway.

## The town of Unna

`area_town.py` describes the 2176 metres west of Uelzen, and its data lie in `source/town/`; the fetching scripts take
`town` as an argument. The part is joined last, after everything else, because saved games name a house by its number.

Inside the old town wall `oldtown.py` lays paving and lets houses stand close together; a house may reach a little over
a lane there. `source/town/town.json`, written by hand in metres on the map, holds the line of that wall, the
`landmarks` with a look of their own, the fountains, stalls and trees of the squares, the `places` for the navigation
and the buildings that are left out. `looks` gives a building of the data a look of its own without changing its number,
and `paving` lays ground that the data lack. The fronts, the signs and the stalls are made up.

Its `roads` give names to streets that have none in the data, such as the roundabouts, without which nobody drives there, and list
the one-way streets; `bus_stops` renames stops or leaves them out. `bus_station.py` puts up the bus station from
`source/town/bus_station.json`.

`source/town/parks.json` holds the small parks and the square with the large fountain: the ways of the data that are left out,
the winding ones that take their place, round places, flower beds and what stands there. `parks.py` puts them in place after
everything has been planted, so that nothing else moves.

`mall.py` gives the shopping centre beside the station its look from `source/town/mall.json`, and lays its yard and the
square in front of it. It runs after the other buildings, as the ramp into its car park is one more building.

`railway.py` leads the two through tracks of Uelzen on to the western rim along the tracks of the data. Where streets
pass below them, `railBridges` in `world.json` has an entry. Streams run in pipes below the railway.

`source/station_unna.json` holds the platforms of the town with their roofs, the paved square and the gravel between the
tracks. Its `underpass` is the tunnel that leads to the platforms, and `fences` keep everybody else off them.
What goes on there, such as people with suitcases, is in `frontend/src/map/stationLife.ts`.
`shuttle` in `source/loop.json` is the way of the train between Unna and Mühlhausen with its two switches.
Post, winter service and errands stay in the villages (`UNNA` in `frontend/src/map/villages.ts`).

## Licence of the data

The files in `tools/map/source/` and `frontend/public/map/` are derived from OpenStreetMap,
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), and are available
under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). They were
downloaded through [Overture Maps](https://overturemaps.org), which adds estimated heights of some
buildings by Microsoft under the same licence. Wherever the map is shown, this
credit has to be visible.

Roof colours, solar panels, pools, trees and crops were read from the aerial images of
[Geobasis NRW](https://www.bezreg-koeln.nrw.de/geobasis-nrw). The heights come from the
[Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS, which combine open sources
such as EU-DEM and SRTM; see their [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
Both are named next to the credit for OpenStreetMap. Solar panels, pools and corrected roof colours
(`roofs`) are in `source/aerial_by_eye.json`, which counts before `source/aerial.json`.

`source/halls.json` lists halls that the aerial images show and OpenStreetMap lacks. `halls.py` puts them up last of
all, so that every other building keeps its number in `world.json`.

`source/school.json` holds the Osterfeldschule: the look of its buildings, which it names by their number, its yards,
the playground and what stands there. `school.py` puts it in place after the halls and moves nothing else.

`source/playground.json` holds the playgrounds at the Mühlpfad and at the Dreishofstraße in Uelzen. `playground.py` clears
their plots, lays lawn and sand and puts everything up, after all else.

`source/ways.json` adds ways that OpenStreetMap lacks (`ways`) and leaves others out (`left_out`). Where a path crosses a stream, it gets a bridge with handrails by itself.

## Closed ways

The last step, `closures.py`, closes every street, track and path that leaves the map with a
building site, a police road block, a fallen tree or boards. It finds them by itself; the table
`WAYS` says what stands at which street, and `None` leaves one open.

## Avenues

`avenues.py` plants the trees beside the country roads from `source/avenues.json`, where each stands as
a distance along its road, read by eye from the aerial images. Street photos on
[Mapillary](https://www.mapillary.com) (CC BY-SA 4.0) helped to read them; no photo is part of the game.
The stretches under `edged` get a white line along each edge instead of one in the middle, and no lamps.

## Fronts

`source/fronts.json` gives houses along the photographed streets their real look: walls, roof, storeys, and
another material above the ground floor (`upper`) or in the gable (`gable`). Each entry names a place in its house.
It was read by eye from street photos on Mapillary, most of them from 2017 and 2018. Where a photo and the newer
aerial images differ, the aerial image counts. Nothing in this file adds, moves or removes a house.

## Roadside

`source/roadside.json` lists guard rails, railings, wooden poles and yellow direction signs, read by eye from the
same photos. `roadside.py` puts them beside the street and leaves out every spot that something else already takes. Its `gardens` are hedges, walls and fences along the
pavement; there the made-up ones give way. `traffic` holds signs that Mapillary found on the photos.

`source/markings.json` names the streets with pavements of asphalt, the stretches without a line in the middle, and
the parking bays and hatched areas. `markings.py` adds the broken lines where a side street joins a through road.

## Signs

After everything else, `signs.py` moves signs and street lamps to the best place beside their street: right
behind the pavement, or beside the road where there is none, and never behind the fence of a garden. A traffic
sign stays on its side of the street. The table `SIGNS` holds the size of the pictures; a sign that gets a
wider picture needs a new width there, and a new kind of sign a new line. What finds no place beside the
street is listed at the end of the build as `signs on a street`.

## The railway loops and the stations

`loop.py` lays the tracks of two loops from `source/loop.json`: corners with the radius of their bends. The small
loop leads around Mühlhausen, the large one by way of Uelzen and the line to Hamm. The tracks come after everything
else and take out what stands in their way, so that nothing else moves. It also sets the gates, and lists in
`world.json` the closed `loops` and the ways `through` of trains that turn off between the main line and Hamm.
The stations are drawn by hand in `source/station.json` and
`source/station_north.json`, and the one in Uelzen in `source/station_uelzen.json`. None of this exists in reality.

## The fire station

`firehouse.py` gives the fire station its look and lays its paved yard from `source/firehouse.json`. The yard is a ground
of its own, `forecourt`, which also lies in the garage, as that is seen through the gate. The west of the yard is the way
out for the fire engine; feasts use the east.

`machine_shed.py` turns the barn on the farm at the Mühlhauser Berg into one with open bays, from
`source/machine_shed.json`. Its floor is a ground of its own, `barn`.

## The kindergarten and the parish hall

`kindergarten.py` gives both their look and lays their gardens from `source/kindergarten.json`: what is paved, the sand, the
track for trikes, the fence of crayons, the parking bays and what stands there.

## The hen house

`henhouse.py` makes the small building beside the farmhouse of the dairy farm a hen house and lays its run from
`source/hens.json`, after the aerial image.

## The motorway and its rest areas

`restareas.py` joins the carriageways of the A 44 and lays its two rest areas from `source/restareas.json`, last of all and
without drawing lots, so that nothing else moves. Lanes, bays, toilets and the noise wall are read by eye from the aerial
images; signs, tables and who parks there are invented. It writes `highway` into `world.json`: both carriageways in the
direction in which they are driven, the ways from the motorway to a parking place and back, and the vehicles that stand there.
`frontend/src/vehicles/highway.ts` lets the traffic drive on them.

## The sports ground

`sports.py` fences the sports ground and gives its buildings their use from `source/sports.json`. It comes after everything else and
appends the porch of the changing rooms, so that every other building keeps its number.

## The large cowshed

`cow_hall.py` gives the large hall in the north of the village its look, clears the ways to its two gates and sets out its
yards, from `source/cow_hall.json`.

## Openings in fences

`openings.py` runs at the very end and cuts the gaps listed in `source/openings.json` into fences, hedges and garden walls.
A fence stops the player everywhere, so a garden that it closes on all sides needs an entry there.
