"""Build selected grade-nine water and protected-area rings from OSM full relations.
Usage: python scripts/prepare-belarus-grade9-areas.py INPUT_DIRECTORY OUTPUT_JS
Input files: <relation ID>.osm from OpenStreetMap's "full" relation API.
Requires Shapely 2.x. Rings follow the project's latitude,longitude convention.
"""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from shapely import LineString, Point, unary_union
from shapely.ops import polygonize

src, dest = map(Path, sys.argv[1:])
labels = {
    '160997': ('Дривяты', 55.606812, 27.028669, 'water'),
    '13887408': ('Долгое', 55.236111, 28.157222, 'water'),
    '28758': ('Заславское водохранилище', 53.976883, 27.370805, 'water'),
    '6451322': ('Налибокский', 53.865881, 26.389629, 'natural'),
}
shapes = {}
for oid, (name, lat, lon, kind) in labels.items():
    doc = ET.parse(src / (oid + '.osm'))
    rel = doc.find(f'relation[@id="{oid}"]')
    nodes = {a.attrib['id']: (float(a.attrib['lon']), float(a.attrib['lat'])) for a in doc.findall('node')}
    ways = {w.attrib['id']: [nodes[n.attrib['ref']] for n in w.findall('nd')] for w in doc.findall('way')}
    lines = {'inner': [], 'outer': []}
    for ref in rel.findall('member'):
        if ref.attrib['type'] == 'way' and ref.attrib['role'] in lines:
            lines[ref.attrib['role']].append(LineString(ways[ref.attrib['ref']]))
    outer, inner = (list(polygonize(lines[k])) for k in ('outer','inner'))
    assert outer
    boundary = unary_union(outer).difference(unary_union(inner))
    assert boundary.geom_type in ('Polygon','MultiPolygon') and boundary.is_valid
    tolerance=0.00055
    for _ in range(10):
        reduced=boundary.simplify(tolerance,preserve_topology=True)
        if reduced.is_valid and reduced.contains(Point(lon,lat)) and boundary.symmetric_difference(reduced).area / boundary.area < .035:
            break
        tolerance/=2
    else:
        raise ValueError(f'{name}: topology-preserving simplification failed')
    parts = reduced.geoms if reduced.geom_type=='MultiPolygon' else [reduced]
    rings = [[[round(y,6),round(x,6)] for x,y in ring.coords][:-1]
             for part in parts for ring in [part.exterior, *part.interiors]]
    assert min(len(r) for r in rings) >= 3
    shapes[name] = {'name': name, 'kind': kind, 'quality': 'osm', 'rings': rings,
                    'source': 'https://www.openstreetmap.org/relation/' + oid,
                    'license':'ODbL 1.0','sourceVersion': int(rel.attrib['version'])}
payload = json.dumps(shapes, ensure_ascii=False, separators=(',',':'))
dest.write_text('/* © OpenStreetMap contributors, ODbL 1.0. Grade 9 only. */\nwindow.GLOBE_GRADE9_AREAS='+payload+';\n')
