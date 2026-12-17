#!/usr/bin/env python3
"""Build a WGS84 educational outline of the Pechora coal basin from Rosnedra Fig. 11."""
import argparse
import hashlib
import json
from pathlib import Path

import fitz
import numpy as np
from osgeo import ogr
from pyproj import CRS, Transformer

PDF_HASH = "1b1f15df929da898464569046cff2c88ef32dfbf0e5d38f363b56016117bb247"
SOURCE_URL = "https://rosnedra.gov.ru/data/Files/File/7992.pdf#page=85"
PROJ = "+proj=aea +lat_1=60 +lat_2=70 +lat_0=0 +lon_0=55 +ellps=WGS84 +units=m"
AFFINE = np.asarray([
    [4.4621323970794995, 3.5138754422630525],
    [3.6724053972537876, -4.576964172923671],
    [-28.652670757653663, 884.088669943323],
])
METRIC = "+proj=laea +lat_0=67 +lon_0=62 +ellps=WGS84 +units=m"
SOURCE_INDEX = 292
ANCHOR = (64.01, 67.5)


def read_path(pdf: Path) -> np.ndarray:
    with pdf.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != PDF_HASH:
            raise ValueError("Unexpected Rosnedra PDF SHA-256.")
    with fitz.open(pdf) as doc:
        path = doc[84].get_drawings()[SOURCE_INDEX]
    expected_color = (0.4359960258, 0.6409857273, 0.7689936757)
    if len(path["items"]) != 151 or not np.allclose(path["fill"], expected_color, atol=1e-8):
        raise ValueError("Unexpected PDF Pechora path.")
    samples = []
    for kind, *items in path["items"]:
        points = np.array([list(x) for x in items])
        if samples and np.linalg.norm(samples[-1] - points[0]) > 0.002:
            raise ValueError("Unexpected disconnected part in path.")
        if not samples:
            samples.append(points[0])
        if kind == "l":
            samples.append(points[-1])
        elif kind == "c":
            for t in (0.25, 0.5, 0.75, 1.0):
                samples.append(
                    (1-t)**3 * points[0] + 3*t*(1-t)**2*points[1]
                    + 3*t*t*(1-t)*points[2] + t**3*points[3]
                )
        else:
            raise ValueError(f"Unexpected segment: {kind}")
    if len(samples) != 434 or not np.allclose(samples[0], samples[-1], atol=1e-8):
        raise ValueError("Unexpected open or incomplete ring.")
    return np.array(samples)


def polygon(coords):
    ring = ogr.Geometry(ogr.wkbLinearRing)
    for x, y in coords:
        ring.AddPoint_2D(float(x), float(y))
    ring.CloseRings()
    geom = ogr.Geometry(ogr.wkbPolygon)
    geom.AddGeometry(ring)
    return geom


def transform_coords(tf, points, *, inverse=False):
    return np.column_stack(
        tf.transform(*np.asarray(points)[:, :2].T, direction=("INVERSE" if inverse else "FORWARD"))
    )


def build(pdf: Path):
    # The PDF contains its own arbitrary page coordinate system. Undo the
    # fitted affine shift/rotation and the fit's 100-km unit scaling.
    xy = ((read_path(pdf) - AFFINE[2]) @ np.linalg.inv(AFFINE[:2])) * 1e5
    aea = Transformer.from_crs(4326, CRS.from_proj4(PROJ), always_xy=True)
    ll = transform_coords(aea, xy, inverse=True)
    laea = Transformer.from_crs(4326, CRS.from_proj4(METRIC), always_xy=True)
    native = polygon(transform_coords(laea, ll))
    if not native.IsValid():
        raise ValueError("Source outline did not georeference as a valid polygon.")
    gl = native.SimplifyPreserveTopology(800)
    if not gl.IsValid() or gl.GetGeometryCount() != 1:
        raise ValueError("Simplification changed topology.")
    err = gl.SymDifference(native).GetArea() / native.GetArea()
    if err >= 0.006:
        raise ValueError(f"Simplification changed too much: {err:.3%}.")
    ring = [
        [round(float(x), 6), round(float(y), 6)]
        for x, y in transform_coords(laea, gl.GetGeometryRef(0).GetPoints(), inverse=True)
    ]
    if sum(x0*y1 - x1*y0 for (x0, y0), (x1, y1) in zip(ring, ring[1:])) < 0:
        ring.reverse()
    if len(ring) != 176 or ring[0] != ring[-1]:
        raise ValueError("Unexpected final ring shape.")
    final = polygon(ring)
    if not final.IsValid():
        raise ValueError("Rounded WGS84 ring is invalid.")
    controls = {
        ANCHOR: True, (64.0613, 67.4967): True,
        (63.794, 67.581): True, (60.1315, 66.0398): True,
        (57.5282, 65.995): False, (66.6182, 66.5375): False,
        (57.2180, 65.1485): False,
    }
    for (x, y), inside in controls.items():
        p = ogr.Geometry(ogr.wkbPoint)
        p.AddPoint_2D(x, y)
        if bool(final.Contains(p)) != inside:
            raise ValueError(f"Control point did not match: {(x,y)}")
    return {"type": "FeatureCollection", "features": [{
        "type": "Feature", "properties": {
            "id": "pechora", "name": "Печорский угольный бассейн",
            "source": SOURCE_URL, "source_path_index": SOURCE_INDEX,
            "label_anchor": list(ANCHOR),
        },
        "geometry": {"type": "Polygon", "coordinates": [ring]},
    }]}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("pdf", type=Path)
    cli.add_argument("geojson", type=Path)
    args = cli.parse_args()
    args.geojson.write_text(
        json.dumps(build(args.pdf), ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n",
        encoding="utf-8",
    )

