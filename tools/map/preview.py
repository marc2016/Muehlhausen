"""Put the preview of the map into one folder, ready for any web server.

    python3 tools/map/preview.py <folder> && python3 -m http.server -d <folder>
"""

import shutil
import sys
from pathlib import Path

HERE = Path(__file__).parent
target = Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=True)
page = (HERE / "preview" / "preview.html").read_text()
(target / "index.html").write_text('<!DOCTYPE html>\n<html lang="de">\n<meta charset="utf-8">\n' + page)
for source in (*(HERE / "preview").glob("*.js"), *(HERE.parent.parent / "frontend" / "public" / "map").iterdir()):
    shutil.copy(source, target / source.name)
