"""Put the preview of the map into one folder, ready for any web server.

    python3 tools/map/preview.py <folder> && python3 -m http.server -d <folder>
"""

import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
target = Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=True)
page = (HERE / "preview" / "preview.html").read_text()
(target / "index.html").write_text('<!DOCTYPE html>\n<html lang="de">\n<meta charset="utf-8">\n' + page)
# The drawing code is the one of the game, so its packages have to be installed (npm ci).
FRONTEND = HERE.parent.parent / "frontend"
subprocess.run(
    [FRONTEND / "node_modules" / ".bin" / "rolldown", HERE / "preview" / "preview.js", "--file", target / "preview.js"],
    check=True,
)
for source in (FRONTEND / "public" / "map").iterdir():
    shutil.copy(source, target / source.name)
