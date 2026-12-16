#!/usr/bin/env python3
"""Add the published CEED6 North American craton (main continent only)."""
import hashlib
import json
from pathlib import Path
import sys
import shapefile
from shapely import MultiPolygon, orient_polygons, set_precision
from shapely.geometry import Point, mapping, shape
from shapely.ops import polylabel

src, target = map(Path, sys.argv[1:])
digests = {'.shp':'873ac92d410f2fd91f56bd4d43b9bd45038280f3a336d28ea89d91ee7eca2a28',
           '.dbf':'84df5bb2eca7e31d115fd11f775e11807e7abd05374cca9aa999b285041ce36b'}
for ext, digest in digests.items():
    assert hashlib.sha256(src.with_suffix(ext).read_bytes()).hexdigest() == digest
r = shapefile.Reader(str(src))
assert len(r) == 1
rec = r.shapeRecord(0)
assert rec.record['RecID'] == 170 and rec.record['DESCR']=='North American craton'
assert rec.record['TOAGE']==0 and rec.record['Source']=='CEED_2015'
g = shape(rec.shape.__geo_interface__)
assert g.geom_type=='Polygon' and g.is_valid
s = orient_polygons(set_precision(g.simplify(.05, preserve_topology=True), .0001))
assert s.geom_type=='Polygon' and s.is_valid and g.symmetric_difference(s).area/g.area < .004
q = polylabel(s, tolerance=.015)
anchors = [(-90,51),(-100,47),(-100,60),(round(q.x,4),round(q.y,4))]
assert all(s.contains(Point(*p)) and g.contains(Point(*p)) for p in anchors)
assert all(s.contains(Point(*p)) for p in [(-110,56),(-93,44),(-97,36)])
assert all(not s.covers(Point(*p)) for p in [(-125,50),(-120,38),(-74,40),(-42,68),(-99,22)])
url = 'https://github.com/Swanson-Hysell-Group/Laurentia_Paleogeography'
key = 'Северо-Американская платформа'
p = json.loads(target.read_text())
assert key in p['referenceAnchors']
p['schoolOutlines'][key] = {
    'points':anchors, 'geometry':mapping(MultiPolygon([s])),
    'source':{'title':'Swanson-Hysell (2021), Laurentia_CEED6, North American craton (CEED 2015)',
        'url':url, 'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/',
        'commit':'fcbaff6f820c554a12040f2bbe1014de3f406289','path':'Data/Laurentia_CEED6.shp','sourceId':170,
        'scope':'Published craton model at 0 Ma; mapped main continental portion only, not Greenland and not the North American Plate.',
        'scopeText':{'ru':'Показан обобщённый контур материковой части платформы, без Гренландии.',
                     'be':'Паказаны абагульнены контур мацерыковай часткі платформы, без Грэнландыі.',
                     'en':'Generalized outline of the mainland platform, excluding Greenland.'}}
}
target.write_text(json.dumps(p, ensure_ascii=False, separators=(',',':'))+'\n')
print(f'VALID LAURENTIA: {len(s.exterior.coords)-1} vertices; {s.bounds}')
