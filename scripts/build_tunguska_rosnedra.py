#!/usr/bin/env python3
"""Regenerate the reviewed Tunguska coal polygon from the official PDF."""
import argparse
import hashlib
import json
from pathlib import Path

import fitz
import numpy as np
from osgeo import ogr
from pyproj import CRS, Transformer
from pyproj.enums import TransformDirection

from build_grade8_rosnedra_coal import SHA, SOURCE, parts

PROJ = "+proj=aea +lat_1=50 +lat_2=70 +lat_0=0 +lon_0=95 +ellps=WGS84 +units=m"
AFFINE = np.array([[5.737923580698137, 0.4221102544823404],
                   [0.4399764751553503, -5.597009513108748],
                   [280.19769674444035, 996.3423397820053]])

def polygon(ring):
    return ogr.CreateGeometryFromJson(json.dumps({"type": "Polygon", "coordinates": [ring.tolist()]}))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if hashlib.sha256(args.pdf.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected edition of the Rosnedra PDF")
    with fitz.open(args.pdf) as pdf:
        page = pdf[84]
        drawing = page.get_drawings()[295]
        assert len(drawing["items"]) == 1250 and drawing["even_odd"]
        label = next(fitz.Rect(w[:4]) for w in page.get_text("words") if w[4] == "Тунгусский")
        assert drawing["rect"].contains(label)
        original, = parts(drawing)
    raw = polygon(np.asarray(original))
    fixed = raw.MakeValid(["METHOD=LINEWORK"])
    shell, spurs = list(fixed)
    assert shell.GetGeometryName() == "POLYGON" and shell.GetGeometryCount() == 1
    assert abs(shell.GetArea() - raw.GetArea()) < 1e-7
    assert spurs.GetGeometryName() == "MULTILINESTRING" and spurs.GetGeometryCount() == 3 and spurs.GetArea() == 0
    xy = np.array(shell.GetGeometryRef(0).GetPoints())[:, :2]
    xy = (xy - AFFINE[2]) @ np.linalg.inv(AFFINE[:2]) * 100000
    proj = Transformer.from_crs(4326, CRS.from_proj4(PROJ), always_xy=True)
    ll = np.column_stack(proj.transform(*xy.T, direction=TransformDirection.INVERSE))
    geo = polygon(ll)
    assert geo.IsValid()
    simplified = geo.SimplifyPreserveTopology(.014)
    assert simplified.IsValid() and simplified.GetGeometryCount() == 1
    shape = json.loads(simplified.ExportToJson())
    ring = np.asarray(shape["coordinates"][0])
    signed2 = np.sum(ring[:-1,0]*ring[1:,1] - ring[1:,0]*ring[:-1,1])
    ring = np.round(ring if signed2 > 0 else ring[::-1], 6)
    assert polygon(ring).IsValid() and np.array_equal(ring[0], ring[-1])
    shape["coordinates"] = [ring.tolist()]
    feature = {"type": "Feature", "properties": {
        "name": "Тунгусский угольный бассейн", "source": SOURCE, "anchor": [100.5, 61.5]
    }, "geometry": shape}
    args.output.write_text(json.dumps(feature,ensure_ascii=False,separators=(",",":"))+"\n", encoding="utf-8")

if __name__ == "__main__":
    main()
