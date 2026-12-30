# Map of Mühlhausen

Builds the map of the game from OpenStreetMap. The finished map is in
[`frontend/public/map/`](../../frontend/public/map); the scripts are only needed to change it.

```bash
pip install -r tools/map/requirements.txt
python3 tools/map/build_map.py                  # build the map from the stored data
python3 -m unittest discover tools/map          # check it
python3 tools/map/preview.py /tmp/preview       # look at it, on foot and by car
python3 -m http.server -d /tmp/preview 8000     # then open http://localhost:8000
python3 tools/map/fetch_osm.py                  # only to get newer OpenStreetMap data
```

To show another part of the village, change `area.py`, download the data and build again.

## Licence of the data

The files in `tools/map/source/` and `frontend/public/map/` are derived from OpenStreetMap,
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), and are available
under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). They were
downloaded through [Overture Maps](https://overturemaps.org), which adds estimated heights of some
buildings by Microsoft under the same licence. Wherever the map is shown, this
credit has to be visible.
