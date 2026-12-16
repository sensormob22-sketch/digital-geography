"""Generate the separate CC BY Yelnia contour from the verified WGS84 RSIS export."""
import hashlib
import json
from pathlib import Path
import sys

source, output = map(Path, sys.argv[1:])
raw = source.read_bytes()
assert hashlib.sha256(raw).hexdigest() == "359774cd3aedf6a8a89c5e2a5453370254d3008b624c68183f06913be200d0e2"
[feature] = json.loads(raw)["features"]
assert feature["properties"]["v_idris"] == 27723514
assert feature["geometry"]["type"] == "Polygon"
[ring] = feature["geometry"]["coordinates"]
assert len(ring) == 745 and ring[0] == ring[-1]
area = {
    "name": "Ельня",
    "kind": "natural",
    "quality": "ramsar",
    "rings": [[[lat, lon] for lon, lat in ring[:-1]]],
    "source": "https://rsis.ramsar.org/ris/1218",
    "attribution": "Ramsar Sites Information Service · CC BY 4.0",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
    "sourceDate": "2016",
    "rsisId": 27723514,
}
output.write_text("/* Ramsar Sites Information Service (CC BY 4.0), Grade 9 only. Separate from OSM. */\n"
                  + "window.GLOBE_GRADE9_RAMSAR_AREAS="
                  + json.dumps({area["name"]:area}, ensure_ascii=False, separators=(",",":")) + ";\n", encoding="utf-8")
