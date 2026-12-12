#!/usr/bin/env python3
"""Build geographic flag anchors from local world-atlas and pinned Natural Earth.
Run: python scripts/build-country-flag-anchors.py /path/to/ne_10m_admin_0_countries.geojson
Requires Shapely 2.x; expected SHA-256 verified before use.
"""
import hashlib
import json
import math
import re
import sys
from pathlib import Path

from shapely import affinity, make_valid
from shapely.geometry import Point, Polygon, shape
from shapely.ops import polylabel, unary_union

ROOT = Path(__file__).resolve().parents[1]
GLOBE = ROOT / 'public/globus'
SRC = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson'
DIGEST = '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255'

def polygons(geometry):
    if geometry.is_empty:
        return
    if isinstance(geometry, Polygon):
        yield geometry
    elif hasattr(geometry, 'geoms'):
        for component in geometry.geoms:
            yield from polygons(component)

def unpack(path):
    t = json.loads(path.read_text())
    scale, offset = t['transform']['scale'], t['transform']['translate']
    arcs = []
    for arc in t['arcs']:
        x = y = 0
        points = []
        for dx, dy in arc:
            x += dx
            y += dy
            points.append((x * scale[0] + offset[0], y * scale[1] + offset[1]))
        arcs.append(points)

    def decode_ring(ids):
        ring = []
        for i in ids:
            points = arcs[i] if i >= 0 else arcs[~i][::-1]
            ring.extend(points if not ring else points[1:])
        return ring

    result = {}
    for entry in t['objects']['countries']['geometries']:
        if entry.get('id') is None or entry['type'] not in ('Polygon', 'MultiPolygon'):
            continue
        parts = [entry['arcs']] if entry['type'] == 'Polygon' else entry['arcs']
        for part in parts:
            if not part:
                continue
            rings = [ring for row in part if len(ring := decode_ring(row)) >= 4]
            if rings:
                result.setdefault(str(entry['id']).zfill(3), []).extend(polygons(make_valid(Polygon(rings[0], rings[1:]))))
    return {key: unary_union(parts) for key, parts in result.items()}

def build(high):
    if hashlib.sha256(high).hexdigest() != DIGEST:
        raise ValueError(f'Unexpected file checksum: use exactly {SRC}')
    detailed = {}
    for feature in json.loads(high)['features']:
        detailed.setdefault(feature['properties']['ISO_A2_EH'].lower(), []).append(feature)
    world = unpack(GLOBE / 'world-50m.json')
    registry = json.loads(re.search(r'const flagCodes=(\{[^\n]*\});', (GLOBE / 'country-facts.js').read_text())[1])
    g8 = json.loads(re.search(r'const countries=Object.assign\(Object.create\(null\),(\{[^\n]*\})\);', (GLOBE / 'grade8-data.js').read_text())[1])
    codes = sorted(set(registry.values()) | {entry['iso'] for entry in g8.values()})
    city_names = {key: value['iso'] for key, value in g8.items()}
    text = (GLOBE / 'objects.js').read_text()
    preferred = {}
    for name, lat, lon in re.findall(r'([^";\n]+)\|(-?[\d.]+)\|(-?[\d.]+)\|Государство(?=[;"])', text):
        if name in city_names:
            preferred[city_names[name]] = (float(lon), float(lat))
    results, fine = {}, {}
    for iso in codes:
        f = max(detailed[iso], key=lambda feature: shape(feature['geometry']).area)
        numeric = str(f['properties']['ISO_N3_EH']).zfill(3)
        highres = make_valid(shape(f['geometry']))
        render = world.get(numeric)
        # Compare matching real country polygons, not labels, bounding boxes,
        # arbitrary offsets or a neighboring country's territory.
        common = highres.intersection(render) if render is not None else highres
        candidates = sorted(polygons(common), key=lambda p:p.area*math.cos(math.radians(p.centroid.y)), reverse=True)
        high_only = not candidates or render is None
        if high_only:
            # Generalization/quantization at 1:50m can shift a microstate's
            # whole polygon. Keep the 1:10m source-model anchor; never
            # move it into a mismatched coarse shape.
            candidates = sorted(polygons(highres), key=lambda p:p.area*math.cos(math.radians(p.centroid.y)), reverse=True)
        main = candidates[0]
        if high_only:
            fine[iso] = {'id': numeric, 'rings': [[[round(x, 6), round(y, 6)] for x, y in ring.coords] for ring in [main.exterior, *main.interiors]]}
        lat = main.representative_point().y
        cos = max(.08, math.cos(math.radians(lat)))
        scaled = affinity.scale(main, xfact=cos, yfact=1, origin=(0, 0))
        minx, miny, maxx, maxy = scaled.bounds
        tolerance = max(.000002, min(.025, min(maxx-minx, maxy-miny)/90))
        interior = polylabel(scaled, tolerance=tolerance)
        candidate = Point(interior.x/cos,interior.y)
        if iso in preferred:
            existing = Point(preferred[iso])
            existing_scaled = affinity.scale(existing, xfact=cos, yfact=1, origin=(0,0))
            if main.contains(existing) and scaled.boundary.distance(existing_scaled) >= scaled.boundary.distance(interior)*.40:
                candidate, interior = existing, existing_scaled
        lon, lat = round(candidate.x, 6), round(candidate.y, 6)
        assert main.contains(Point(lon,lat)), iso
        clearance = round(scaled.boundary.distance(interior), 6)
        results[iso] = [lat, lon, clearance, numeric, high_only]
    print('/* Generated by scripts/build-country-flag-anchors.py; Natural Earth public domain */')
    print('(function(){\x27use strict\x27;')
    print('window.GLOBE_COUNTRY_FLAG_ANCHORS=Object.freeze({')
    print(',\n'.join('  '+json.dumps(iso)+':Object.freeze('+json.dumps(row,separators=(',',':'))+')' for iso,row in results.items()))
    print('});')
    print('window.GLOBE_COUNTRY_FINE_OUTLINES=Object.freeze('+json.dumps(fine,separators=(',',':'))+');\n})();')

if __name__ == '__main__':
    build(Path(sys.argv[1]).read_bytes())
