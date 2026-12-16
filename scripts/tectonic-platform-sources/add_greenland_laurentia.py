#!/usr/bin/env python3
"""Add the documented Greenland Precambrian component; preserve the mainland source."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from pyproj import Transformer
from shapely import MultiPolygon, orient_polygons, set_precision, transform, union_all
from shapely.geometry import Point, mapping, shape
from shapely.ops import polylabel

src, target = map(Path, sys.argv[1:])
assert hashlib.sha256(src.read_bytes()).hexdigest() == '5a5ff9da44744e218916ec48cdfc226584caf8eeb3bb22b75e8aefe50f6c3e51'
units = ['Inglefield Orogen', 'Ketilidian Orogen', 'Nagssugtoqidian Orogen',
         'North Atlantic Craton', 'Rae Craton', 'Rinkian Orogen', 'Victoria Fjord Terrane']
with tempfile.TemporaryDirectory() as d:
    p = Path(d)/'features.json'
    subprocess.run(['ogr2ogr','-f','GeoJSON',str(p),str(src),'-select','PROVINCE'],check=True)
    records = json.loads(p.read_text())['features']
picked = [r for r in records if r['properties']['PROVINCE'] in units]
assert len(picked)==15 and {r['properties']['PROVINCE'] for r in picked}==set(units)
g = union_all([shape(r['geometry']) for r in picked])
assert g.is_valid and g.area>1e12
s = g.simplify(1200, preserve_topology=True)
assert s.is_valid and g.symmetric_difference(s).area/g.area < .025
wgs = Transformer.from_crs(3413,4326,always_xy=True).transform
representable = MultiPolygon([p for p in getattr(s,'geoms',[s]) if p.area>=10_000_000])
assert (s.area-representable.area)/s.area < .004
ll = orient_polygons(set_precision(transform(representable,wgs,interleaved=False), .0001))
pieces = sorted(getattr(ll,'geoms',[ll]),key=lambda p:-p.area)
assert all(x.geom_type=='Polygon' and x.is_valid for x in pieces)
assert all(ll.contains(Point(*q)) for q in [(-42,68),(-45,80),(-44,64),(-59,76)])
assert all(not ll.covers(Point(*q)) for q in [(-26,73),(-120,38),(-55,64)])
main = json.loads(target.read_text())
r = main['schoolOutlines']['Северо-Американская платформа']
original = shape(r['geometry'])
# Drop only a prior run's Greenland components on deterministic rebuild.
mainland = [p for p in original.geoms if p.bounds[0]<-100]
assert len(mainland)==1 and mainland[0].disjoint(ll)
r['geometry'] = mapping(MultiPolygon(mainland+pieces))
r['points'] = [p for p in r['points'] if p[0]<-60]
for area in pieces[:4]:
    q=polylabel(area,tolerance=.012)
    a=[round(q.x,4),round(q.y,4)]
    if area.contains(Point(*a)):
        r['points'].append(a)
meta=r['source']
meta['mainlandUrl']='https://github.com/Swanson-Hysell-Group/Laurentia_Paleogeography'
meta['url']='https://doi.org/10.22008/FK2/BUQQ9C'
meta['title']='Swanson-Hysell (2021), Laurentia_CEED6; MacGregor et al. (2024), GEUS Dataverse'
meta['greenland']={'data':'https://doi.org/10.22008/FK2/BUQQ9C/IKI9FS',
                    'paper':'https://doi.org/10.1029/2023GL107357',
                    'license':'CC0 1.0','units':units}
meta['scope']='Published CEED6 mainland geometry plus generalized mapped Greenland cratons and ancient basement belts. Uncertain central regions and younger folded margins not filled; no oceanic connector.'
meta['scopeText']={'ru':'Обобщённый контур платформы включает древние геологические области Гренландии.',
                   'be':'Абагульнены контур платформы ўключае старажытныя геалагічныя вобласці Грэнландыі.',
                   'en':'The generalized outline includes Greenland’s ancient geological regions.'}
assert shape(r['geometry']).is_valid
target.write_text(json.dumps(main,ensure_ascii=False,separators=(',',':'))+'\n')
print(f'VALID GREENLAND: {len(picked)} published records; {len(pieces)} parts; {sum(len(p.exterior.coords) for p in pieces)} exterior points')
