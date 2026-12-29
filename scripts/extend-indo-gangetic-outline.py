#!/usr/bin/env python3
"""Build the selected Grade 7 lowland from the published NLW v2 division.

Requires Python 3, Shapely 2.2 and pyproj 3.8. Optional raw GeoJSON path avoids
network; with no arguments, download the source. Never run this at runtime.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
import urllib.parse
import urllib.request

import pyproj
import shapely
from shapely.geometry import MultiPolygon, Point, Polygon, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
NAME = 'Индо-Гангская низменность'
SOURCE = ('https://services1.arcgis.com/pf6KDbd8NVL1IUHa/arcgis/rest/services/'
          'Named_Landforms_of_the_World_v2/FeatureServer/1/query')
PARAMS = dict(where='OBJECTID=35', outFields='*', outSR='4326', f='geojson')
ITEM = 'https://www.arcgis.com/home/item.html?id=f975b762b9ca447cb4b7dd1438133d09'
DIGEST = '2d0407ddf4d4ec87806bd616b8cbd2a7b63d5326249d6aec076aa82447a5ebb0'
CRS = '+proj=laea +lat_0=27 +lon_0=80 +datum=WGS84 +units=m +no_defs'


def polygons(g):
    if g.geom_type == 'Polygon':
        return [g]
    return [p for child in getattr(g, 'geoms', []) for p in polygons(child)]


def main():
    raw = (Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else
           urllib.request.urlopen(SOURCE+'?'+urllib.parse.urlencode(PARAMS), timeout=90).read())
    assert hashlib.sha256(raw).hexdigest() == DIGEST, 'Source updated; inspect it before regenerating'
    data = json.loads(raw)
    assert len(data['features']) == 1
    feat = data['features'][0]
    assert (feat['properties']['OBJECTID'], feat['properties']['Division']) == (35, 'Plains of the Indo-Gangetic Lowland')
    fwd = pyproj.Transformer.from_crs(4326, CRS, always_xy=True).transform
    inv = pyproj.Transformer.from_crs(CRS, 4326, always_xy=True).transform
    raw_geom = shape(feat['geometry'])
    projected = shapely.transform(raw_geom, fwd, interleaved=False)
    # Source has self-touching delta rings. Repair polygon topology, do not
    # bridge disjoint components, convex-hull, or manually draw edges.
    repaired = unary_union(polygons(shapely.make_valid(projected)))
    assert repaired.is_valid and repaired.geom_type == 'MultiPolygon'
    assert abs(repaired.area-projected.area)/projected.area < .001
    simplified = repaired.simplify(1500, preserve_topology=True)
    assert simplified.is_valid
    ll = shapely.transform(simplified, inv, interleaved=False)
    def round_ring(r):
        return [(round(lon, 4), round(lat, 4)) for lon, lat in r.coords]
    # Store every component and every hole, as unclosed [latitude, longitude]
    # rings; area-renderer uses an even-odd polygon fill and closes rings.
    baked = MultiPolygon([Polygon(round_ring(p.exterior), [round_ring(h) for h in p.interiors])
                          for p in ll.geoms])
    assert baked.is_valid and len(baked.geoms) == len(repaired.geoms) == 8
    assert sum(len(p.interiors) for p in baked.geoms) == sum(len(p.interiors) for p in repaired.geoms) == 14
    test_geom = shapely.transform(baked, fwd, interleaved=False)
    discrepancy = test_geom.symmetric_difference(repaired).area/repaired.area
    assert discrepancy < .01
    for lon, lat in [(84.341,26.022),(74.34,31.55),(77.21,28.61),(85.14,25.61),(90.4,23.8),(67.5,24.2)]:
        assert baked.contains(Point(lon,lat)), (lon,lat)
    for lon, lat in [(85.32,27.71),(91.1,29.65),(79.08,21.14),(80,18)]:
        assert not baked.covers(Point(lon,lat)), (lon,lat)
    rings = [[[lat, lon] for lon,lat in ring.coords[:-1]]
             for p in baked.geoms for ring in [p.exterior,*p.interiors]]
    outline = dict(name=NAME, kind='natural', quality='named-landforms',
                   source=ITEM, sourceID='NLWv2/1/35', license='CC BY 4.0',
                   rings=rings)
    target = ROOT/'public/globus/grade7-areas.js'
    js = target.read_text()
    marker = ' // NLWv2 Indo-Gangetic Lowland'
    js = re.sub(r'^Object\.assign\(window\.GLOBE_GRADE7_AREAS,.*?\);'+re.escape(marker)+r'\n','',js,flags=re.M)
    anchor = '\n})();'
    assert js.count(anchor) == 1
    payload = json.dumps({NAME:outline}, ensure_ascii=False, separators=(',',':'))
    target.write_text(js.replace(anchor,'\nObject.assign(window.GLOBE_GRADE7_AREAS,'+payload+');'+marker+anchor))
    print(f'{len(baked.geoms)} polygon components, {sum(len(p.interiors) for p in baked.geoms)} holes, '
          f'{sum(len(r) for r in rings)} stored vertices, {repaired.area/1e6:.2f} km² source area, '
          f'{discrepancy*100:.4f}% symmetric difference; valid geometry, catalogue anchor inside')


if __name__ == '__main__':
    main()
