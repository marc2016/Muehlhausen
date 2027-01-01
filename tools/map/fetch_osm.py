"""Download the OpenStreetMap data of Mühlhausen into tools/map/source/.

The data comes from the public Overture Maps bucket, which redistributes OpenStreetMap
as GeoParquet. Only features whose geometry comes from OpenStreetMap are kept: no
machine-detected buildings, and no business listings.

    python3 tools/map/fetch_osm.py [release]
    python3 tools/map/fetch_osm.py west [release]   # the part with Uelzen, into source/west/
    python3 tools/map/fetch_osm.py town [release]   # the part with Unna, into source/town/
"""

import json
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely

if "west" in sys.argv[1:2]:
    from area_west import EAST, NORTH, SOURCE, SOUTH, WEST
elif "town" in sys.argv[1:2]:
    from area_town import EAST, NORTH, SOURCE, SOUTH, WEST
else:
    from area import EAST, NORTH, SOURCE, SOUTH, WEST

RELEASE = "2026-12-16.0"
THEMES = {
    "segment": "transportation",
    "building": "buildings",
    "land_use": "base",
    "land": "base",
    "water": "base",
    "infrastructure": "base",
}
KEEP = ("subtype", "class", "rail_flags", "roof_shape", "num_floors", "height")
TAGS = ("sport", "traffic_signals", "vending", "wall", "crossing_ref")
INFRASTRUCTURE = {
    "bench", "bus_stop", "street_lamp", "parking", "recycling", "post_box", "information", "waste_basket", "wall", "fence",
    "hedge", "retaining_wall", "gate", "traffic_signals", "crossing", "vending_machine", "siren", "bollard", "bicycle_parking",
    "dam", "generator", "communication_tower",
}


def filesystem():
    options = {"anonymous": True, "region": "us-west-2"}
    if ca := os.environ.get("SSL_CERT_FILE"):
        options["tls_ca_file_path"] = ca
    if proxy := os.environ.get("HTTPS_PROXY"):
        url = urlparse(proxy)
        options["proxy_options"] = {"scheme": url.scheme, "host": url.hostname, "port": url.port}
        if url.username:
            options["proxy_options"] |= {"username": url.username, "password": url.password}
    return fs.S3FileSystem(**options)


def main():
    release = next((a for a in sys.argv[1:] if a not in ("west", "town")), RELEASE)
    target = Path(__file__).parent / SOURCE
    target.mkdir(exist_ok=True)
    s3 = filesystem()
    box = shapely.box(WEST, SOUTH, EAST, NORTH)
    where = (
        (pc.field("bbox", "xmin") < EAST) & (pc.field("bbox", "xmax") > WEST)
        & (pc.field("bbox", "ymin") < NORTH) & (pc.field("bbox", "ymax") > SOUTH)
    )
    for kind, theme in THEMES.items():
        path = f"overturemaps-us-west-2/release/{release}/theme={theme}/type={kind}/"
        rows = ds.dataset(path, filesystem=s3, format="parquet").to_table(filter=where).to_pylist()
        features = []
        for row in rows:
            source = next((s for s in row["sources"] if not s["property"]), None)
            if not source or source["dataset"] != "OpenStreetMap":
                continue
            if kind == "infrastructure" and row["class"] not in INFRASTRUCTURE:
                continue
            geometry = shapely.from_wkb(row["geometry"])
            if not geometry.intersects(box):
                continue
            properties = {k: row[k] for k in KEEP if row.get(k)}
            properties["osm"] = source["record_id"]
            properties |= {k: v for k, v in row.get("source_tags") or [] if k in TAGS}
            if surfaces := sorted({r["value"] for r in row.get("road_surface") or [] if r["value"]}):
                properties["surface"] = surfaces[0]
            if row.get("class") == "motorway":  # Which parts of it are bridges
                properties["bridges"] = [f["between"] or [0, 1] for f in row.get("road_flags") or [] if "is_bridge" in f["values"]]
            if name := (row.get("names") or {}).get("primary"):
                properties["name"] = name
            # Rails and motorways keep their full length, because the bridge positions are fractions of it.
            # Everything else is cut a little outside the map.
            if row.get("subtype") != "rail" and row.get("class") != "motorway":
                geometry = shapely.make_valid(geometry).intersection(box.buffer(0.002))
            features.append({
                "type": "Feature",
                "properties": properties,
                "geometry": json.loads(shapely.to_geojson(shapely.set_precision(geometry, 1e-7, mode="pointwise"))),
            })
        features.sort(key=lambda f: (f["properties"]["osm"] or "", str(f["geometry"])))
        lines = ",\n".join(json.dumps(f, ensure_ascii=False) for f in features)
        (target / f"{kind}.geojson").write_text(f'{{"type":"FeatureCollection","release":"{release}","features":[\n{lines}\n]}}\n')
        print(f"{kind}: {len(features)} of {len(rows)}")


if __name__ == "__main__":
    main()
