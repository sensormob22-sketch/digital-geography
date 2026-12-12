"""Explicit maintainer refresh; normal builds never use the network for these polygons.
Requires Shapely 2. Run as: python scripts/refresh-belarus-osm.py
"""
from datetime import date
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

from shapely.geometry import shape, mapping
from shapely import set_precision

IDS = {
    'Беловежская пуща': (4096466, 'Нацыянальны парк «Белавежская пушча»', 'park'),
    'Браславские озёра (нацпарк)': (4520555, 'Нацыянальны парк «Браслаўскія азёры»', 'park'),
    'Нарочанский': (3367925, 'Нацыянальны парк «Нарачанскі»', 'park'),
    'Припятский': (3875969, 'Нацыянальны парк «Прыпяцкі»', 'park'),
    'Березинский биосферный заповедник': (3400208, 'Бярэзінскі біясферны запаведнік', 'park'),
    'Червоное': (540963, 'Чырвонае возера', 'water'),
    'Вилейское водохранилище': (2044468, 'Вілейскае вадасховішча', 'water'),
}
USER_AGENT = 'GeoDigital Belarus school geography (https://geodigital.by/)'
SOURCE = '© OpenStreetMap contributors'
TOLERANCE = .00012


def read(url):
    with urlopen(Request(url, headers={'User-Agent': USER_AGENT}), timeout=30) as f:
        return f.read()


def main():
    lookup = 'https://nominatim.openstreetmap.org/lookup?' + urlencode(dict(
        osm_ids=','.join(f'R{i}' for i, _, _ in IDS.values()), format='geojson',
        polygon_geojson=1, polygon_threshold=0))
    data = {f['properties']['osm_id']: f for f in json.loads(read(lookup))['features']}
    regions = {}
    for name, (i, title, kind) in IDS.items():
        osm = ET.fromstring(read(f'https://api.openstreetmap.org/api/0.6/relation/{i}')).find('relation')
        tags = {t.attrib['k']: t.attrib['v'] for t in osm.findall('tag')}
        assert tags['name'].casefold() == title.casefold(), (tags['name'], title)
        assert tags.get('boundary') in ('protected_area', 'national_park') if kind == 'park' else tags.get('natural') == 'water', (i, tags)
        g = shape(data[i]['geometry'])
        assert g.is_valid and not g.is_empty
        h = set_precision(g.simplify(TOLERANCE, preserve_topology=True), .000001)
        def polys(x):
            return [x] if x.geom_type == 'Polygon' else list(x.geoms)
        def signature(x):
            return sorted(len(p.interiors) for p in polys(x))
        assert h.is_valid and not h.is_empty and signature(h) == signature(g)
        assert abs(h.area / g.area - 1) < .0025
        coords = mapping(h)['coordinates']
        if h.geom_type == 'Polygon':
            coords = [coords]
        # The renderer uses an even-odd fill; inner rings remain holes.
        rings = [[[round(lat, 6), round(lon, 6)] for lon, lat in ring[:-1]] for polygon in coords for ring in polygon]
        regions[name] = dict(kind='natural', quality='osm', osmId=i, version=int(osm.attrib['version']),
                             source=f'https://www.openstreetmap.org/relation/{i}', attribution=SOURCE,
                             exteriors=len(polys(h)), holes=sum(signature(h)), rings=rings)
    output = Path('public/globus/protected-belarus-osm.json')
    tmp = output.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(source=SOURCE, license='ODbL 1.0', fetchedOn=str(date.today()),
                   simplificationDegrees=TOLERANCE, regions=regions), ensure_ascii=False, separators=(',', ':'))+'\n')
    tmp.replace(output)


if __name__ == '__main__':
    main()
