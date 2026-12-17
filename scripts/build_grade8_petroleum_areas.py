#!/usr/bin/env python3
"""Build Grade 8 petroleum cartography from USGS province GeoJSON (WGS84).
Usage: python scripts/build_grade8_petroleum_areas.py INPUT.geojson
Requires Shapely 2.2. Outputs the PHP-free static Grade 8 geometry JS module.
"""
import json
from pathlib import Path
import sys
from shapely import unary_union
from shapely.geometry import Point, shape

# Source: USGS WORLD_PROV_CONVENTIONAL, PROVCODE. See Grade 8 method notes.
CATALOG = {
    'Нефтегазоносная провинция Персидского залива': ((50, 26), ('2021','2022','2024','2030')),
    'Западно-Сибирская нефтегазоносная провинция': ((76.7, 61.1), ('1174',)),
    'Мексиканская нефтегазоносная провинция': ((-92.33, 19.65), ('5300','5301','5302','5304','5305','5306','5307')),
    'Западно-Африканская нефтегазоносная провинция': ((6, 4), ('7183','7192','7203')),
    'Нефтегазоносная провинция Северного моря': ((3.249, 56.545), ('4023','4025','4028','4036')),
    'Волго-Уральская нефтегазоносная провинция': ((52.4, 54.8), ('1015',)),
    'Тимано-Печорская нефтегазоносная провинция': ((57.6, 66.1), ('1008',)),
}

def coords(ring):
    return [[round(lat, 4), round(lon, 4)] for lon, lat in list(ring.coords)[:-1]]

def build(document):
    inputs = {}
    for entry in document['features']:
        code = entry['properties']['PROVCODE']
        geom = shape(entry['geometry'])
        assert code not in inputs and geom.is_valid and geom.geom_type in ('Polygon', 'MultiPolygon'), code
        assert -180 <= geom.bounds[0] < geom.bounds[2] <= 180 and -90 <= geom.bounds[1] < geom.bounds[3] <= 90, code
        inputs[code] = geom
    areas = {}
    for name, (anchor, codes) in CATALOG.items():
        raw = unary_union([inputs[code] for code in codes])
        # Drop the internal province boundaries but don't bridge gaps.
        geom = raw.simplify(0.018, preserve_topology=True)
        assert geom.is_valid and (geom.symmetric_difference(raw).area / raw.area) < 0.008, name
        assert geom.covers(Point(*anchor)), f'Marker outside selected source polygons: {name}'
        polys = geom.geoms if geom.geom_type == 'MultiPolygon' else [geom]
        rings = [coords(r) for p in polys for r in [p.exterior, *p.interiors]]
        assert all(len(set(map(tuple, r))) >= 3 for r in rings), name
        areas[name] = dict(name=name,kind='natural',quality='usgs-petroleum',rings=rings)
    return areas

if __name__ == '__main__':
    data = build(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')))
    print('/* Generated from USGS petroleum province polygons; see docs/grade8-petroleum-areas.md. */')
    print('window.GLOBE_GRADE8_RESOURCE_AREAS=Object.freeze({')
    for name, area in data.items():
        print(f'{json.dumps(name, ensure_ascii=False)}:{json.dumps(area, ensure_ascii=False, separators=(",",":"))},')
    print('});')
