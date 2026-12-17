#!/usr/bin/env python3
"""Reproduce the detached parts of the published Kansk–Achinsk outline."""
import argparse
import hashlib
import json
from pathlib import Path

import fitz
import numpy as np
from osgeo import ogr
from pyproj import CRS, Transformer

SOURCE = "https://rosnedra.gov.ru/data/Files/File/7992.pdf#page=85"
SHA = "1b1f15df929da898464569046cff2c88ef32dfbf0e5d38f363b56016117bb247"
PROJ = "+proj=aea +lat_1=45 +lat_2=65 +lat_0=0 +lon_0=95 +ellps=WGS84 +units=m"
# [Albers easting/100 km, Albers northing/100 km, 1] @ AFFINE → PDF points.
AFFINE = np.array([[5.7216117843115235, 0.3939968270349365],
                   [0.39306757017772487, -5.578075094309692],
                   [282.82156899701414, 1000.5159602701515]])
NAME = "Канско-Ачинский буроугольный бассейн"

def parts(drawing):
    result, ring = [], []
    for kind, *coords in drawing["items"]:
        points = np.array([list(x) for x in coords])
        if ring and np.linalg.norm(ring[-1] - points[0]) > .002:
            result.append(ring)
            ring = []
        if not ring:
            ring.append(points[0])
        if kind == "l":
            ring.append(points[-1])
        elif kind == "c":
            for t in (.25, .5, .75, 1.):
                ring.append((1-t)**3*points[0] + 3*t*(1-t)**2*points[1]
                            + 3*t*t*(1-t)*points[2] + t**3*points[3])
        else:
            raise ValueError(f"Unexpected drawing command: {kind}")
    return result + [ring]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if hashlib.sha256(args.pdf.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected edition of the Rosnedra PDF")
    inverse = Transformer.from_crs(CRS.from_proj4(PROJ), 4326, always_xy=True)
    total = ogr.Geometry(ogr.wkbMultiPolygon)
    with fitz.open(args.pdf) as pdf:
        drawing = pdf[84].get_drawings()[302]
        assert len(drawing["items"]) == 435
        for ring in parts(drawing):
            assert np.allclose(ring[0], ring[-1])
            xy = (np.array(ring) - AFFINE[2]) @ np.linalg.inv(AFFINE[:2]) * 100000
            ll = np.column_stack(inverse.transform(*xy.T))
            polygon = ogr.CreateGeometryFromJson(json.dumps({
                "type": "Polygon", "coordinates": [ll.tolist()]}))
            assert polygon.IsValid()
            total.AddGeometry(polygon)
    assert total.IsValid() and total.GetGeometryCount() == 2
    simplified = total.SimplifyPreserveTopology(.009)
    assert simplified.IsValid() and simplified.GetGeometryCount() == 2
    rings = [[[round(lat, 4), round(lon, 4)] for lon, lat in polygon[0]]
             for polygon in json.loads(simplified.ExportToJson())["coordinates"]]
    record = {NAME: {"name": NAME, "kind": "natural", "quality": "rosnedra-coal",
                     "source": SOURCE, "rings": rings}}
    args.output.write_text(
        "/* Public Rosnedra report, figure 11. See docs/grade8-coal-areas.md. */\n"
        "window.GLOBE_GRADE8_COAL_AREAS=Object.freeze("
        + json.dumps(record, ensure_ascii=False, separators=(",", ":")) + ");\n",
        encoding="utf-8")

if __name__ == "__main__":
    main()
