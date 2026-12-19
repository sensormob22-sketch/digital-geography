#!/usr/bin/env python3
"""Derive the Belarusian footprint of the Podlasie–Brest Depression (CC BY-SA 4.0).
Inputs: original Commons SVG, world-atlas@2.0.2 / Natural Earth 50m countries,
and destination JSON. See docs/GRADE9_PODLASIE_BREST.md for attribution.
"""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import nearest_points, substring, transform
from svgpathtools import parse_path

SVG_SHA256 = "86c5efa1a0b3d5c2c76988d8815a84e93337da03362d3f47bbb39ed978ad4d53"
ATLAS_SHA256 = "04342cdc1e3016bcd7db1630de95684d67b79fe3c8c460321e87aef469502394"
SOURCE = "https://commons.wikimedia.org/wiki/File:Belarus_tectonic_map.svg"
LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/"
ANCHOR = (24.24, 52.31)
NAME = "Подлясско-Брестская впадина"


def pinned(path, digest):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Unexpected source SHA-256: {path}")
    return raw


def derive(svg, topology):
    def arc(index):
        points = np.cumsum(topology["arcs"][index if index >= 0 else ~index], axis=0)
        points = points * topology["transform"]["scale"] + topology["transform"]["translate"]
        return points if index >= 0 else points[::-1]

    # Shared 50m Natural Earth topology: start of each of the five Belarus arcs.
    arcs = [-933, -946, -549, -291, -661]
    controls = np.array([arc(i)[0] for i in arcs])
    country = Polygon(np.concatenate([arc(i) for i in arcs]))
    # Exact tripoints from original SVG path/polyline endpoints, see Docs.
    pixels = np.array([[97.581,666.017],[598.951,198.569],[845.564,64.054],
                       [1432.495,1174.913],[117.721,1342.021]])
    X = np.c_[pixels, np.ones(len(pixels))]
    M = np.linalg.lstsq(X, controls, rcond=None)[0]
    metric = Transformer.from_crs(4326,
        "+proj=aea +lat_1=51 +lat_2=56 +lat_0=53.6 +lon_0=28 +ellps=WGS84 +units=m",
        always_xy=True)

    def xy(x, y):
        return M[0,0]*x + M[1,0]*y + M[2,0], M[0,1]*x + M[1,1]*y + M[2,1]

    def project(shape):
        return transform(metric.transform, shape)

    def unproject(x, y):
        return metric.transform(x, y, direction="INVERSE")

    def path(id_):
        node = svg.find(f".//*[@id='{id_}']")
        curves = parse_path(node.attrib["d"])
        pts = []
        for c in curves:
            n = max(1, int(np.ceil(c.length()/3)))
            pts.extend(c.point(i/n) for i in range(n))
        pts.append(curves[-1].end)
        return LineString([(p.real,p.imag) for p in pts])

    north, east, south = [path(i) for i in ["path4216","path4194","path4245"]]
    e0, e1 = Point(east.coords[0]), Point(east.coords[-1])
    n1, _ = nearest_points(north, e0)
    _, s0 = nearest_points(e1, south)
    n = substring(north, 0, north.project(n1))
    s = substring(south, south.project(s0), 0)
    # The east–south seam and west closure are only scaffolding beyond the state.
    for seam in [[e1, s0], [n.coords[0], s.coords[-1]]]:
        assert not country.intersects(transform(xy, LineString(seam)))
    assert n1.distance(e0) < .6, "Unexpected gap in original north/east junction"
    svg_poly = Polygon([*n.coords, *east.coords, *s.coords, n.coords[0]])
    assert svg_poly.is_valid
    clipped = transform(xy, svg_poly).intersection(country)
    assert clipped.geom_type == "Polygon" and clipped.is_valid
    simplified = orient(transform(unproject, project(clipped).simplify(300, preserve_topology=True)), sign=1)
    assert project(clipped.symmetric_difference(simplified)).area/project(clipped).area < .005
    ring = [[round(x,4), round(y,4)] for x,y in simplified.exterior.coords]
    assert Polygon(ring).is_valid and Polygon(ring).contains(Point(ANCHOR))
    assert 52 < Polygon(ring).bounds[3] < 53.1 and Polygon(ring).bounds[2] < 25.45
    return {"type":"FeatureCollection","features":[{
        "type":"Feature",
        "properties":{"name":NAME,"classification":"negative","level":"crystalline basement",
            "source":SOURCE,"sourceAuthor":"JerzyKundrat","year":2019,
            "scale":"Generalized source vector; original scale not specified",
            "license":"CC BY-SA 4.0","licenseUrl":LICENSE,"dateRetrieved":"2026-12-19",
            "sourcePaths":["path4216","path4194","path4245"],
            "scope":"Belarusian section only, clipped to Natural Earth 1:50m"},
        "geometry":{"type":"Polygon","coordinates":[ring]}
    }]}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("commons_svg")
    cli.add_argument("world_topology")
    cli.add_argument("output")
    args = cli.parse_args()
    layer = derive(ET.fromstring(pinned(args.commons_svg, SVG_SHA256)),
                   json.loads(pinned(args.world_topology, ATLAS_SHA256)))
    Path(args.output).write_text(json.dumps(layer, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
