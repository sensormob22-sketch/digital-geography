#!/usr/bin/env python3
"""Merge source-verified school platform outlines into tectonic-platforms.json.
Usage: build-school-platforms.py global_gprv.shp usgs-west.geojson south.geojson tectonic-platforms.json [indostan.geometry.geojson [australian.geometry.geojson antarctic.geometry.geojson]]
Dependencies: Shapely 2.2, pyshp 3.2, pyproj 3.8.
"""
import hashlib
import json
from pathlib import Path
import sys

import shapefile
from pyproj import Geod
from shapely import MultiPolygon, orient_polygons, set_precision, union_all
from shapely.geometry import Point, mapping, shape
from shapely.ops import polylabel

hasterok, usgs, south, target = map(Path, sys.argv[1:5])
for suffix, digest in {
    '.shp': '5e38da12c06b049c7f6b0e71627c1684be856e8847ce098dc963387b055d2f86',
    '.dbf': 'e46de86204d99fe13fe37a90c58f66fdf2b5891f156d0f56310c832e782a37ec',
}.items():
    assert hashlib.sha256(hasterok.with_suffix(suffix).read_bytes()).hexdigest() == digest
geod = Geod(ellps='WGS84')
source = dict(title='Hasterok et al. (2022), global_gprv, Zenodo 6586972',
              url='https://zenodo.org/records/6586972', license='CC BY 4.0',
              licenseUrl='https://creativecommons.org/licenses/by/4.0/')

def encode(original, attribution, preferred=(), outside=(), tolerance=.036):
    assert original.is_valid and not original.is_empty
    g = orient_polygons(set_precision(original.simplify(tolerance, preserve_topology=True), .0001))
    assert g.is_valid and not g.is_empty and original.symmetric_difference(g).area/original.area < .007
    if g.geom_type == 'Polygon':
        g = MultiPolygon([g])
    assert g.geom_type == 'MultiPolygon'
    want = [list(p) for p in preferred] + [[round(q.x,4),round(q.y,4)] for p in sorted(g.geoms,key=lambda v:-v.area) if not (q:=polylabel(p,tolerance=.02)).is_empty]
    assert all(g.contains(Point(p)) and original.contains(Point(p)) for p in want)
    assert all(not g.covers(Point(*p)) for p in outside)
    return {'source': attribution, 'points': want, 'geometry': mapping(g),
            'areaKm2': round(abs(geod.geometry_area_perimeter(g)[0])/1e6)}

units = {i.record['id']: (i.record,shape(i.shape.__geo_interface__))
         for i in shapefile.Reader(str(hasterok)).iterShapeRecords() if i.record['id'] in (65,) or i.record['prov_group']=='Baltic Shield'}
east_ids = sorted(set(units)-{65})
assert east_ids == [451,455,456,457,458,459,460,479,480,481,482,483,484,499,500,501,504]
assert units[65][0]['prov_name']=='Arabian Platform' and units[65][0]['prov_type']=='basin' and units[65][0]['crust_type']=='continental'
south_obj = json.loads(south.read_text())
west_features = json.loads(usgs.read_text())['features']
assert len(west_features)==1 and west_features[0]['properties']=={'PROVCODE':'1174','PROVNAME':'West Siberian Basin'}
entries = {
    'Аравийская платформа': encode(units[65][1], dict(source, records=[65],
        scope='Named sediment-covered Arabian Platform unit in this model; excludes the separately mapped Arabian Shield and East Arabian passive margin.'),
        preferred=[(49.51339,24.26201)],outside=[(39.2,22),(55.5,23)],tolerance=.025),
    'Восточно-Европейская платформа': encode(union_all([units[i][1] for i in east_ids]), dict(source, records=east_ids,
        scope='Dissolved author-defined Baltic Shield province group in the broad school sense: covers Fennoscandia and buried basement (Voronezh, Central Russian and Volgo-Uralia units), Ukrainian Shield and Dnieper–Donets rift; excludes the Urals, Scythian Platform and Timan domain. Not just exposed Baltic Shield.'),
        preferred=[(36,55),(27.56,53.90),(24.94,60.17),(48,55)],outside=[(59,57),(24,44),(40,43)]),
    'Западно-Сибирская плита': encode(shape(west_features[0]['geometry']),
        dict(title='USGS: geologic province 1174, West Siberian Basin',url='https://doi.org/10.3133/ofr97470E',
             license='U.S. public domain',dataUrl='https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/World_Petroleum_Assessments/FeatureServer/2',
             records=['1174'], scope='Regional geologic sedimentary-cover approximation of the platform including the southern Kara shelf, not an extraction block or the whole Eurasian plate. See https://doi.org/10.3390/jmse9030258 for the structural relation. It is not a map of the contacts beneath the cover.'),
        preferred=[(74,61),(71.3719,62.0324)],outside=[(53,56),(100,60),(88,51)]),
    'Южно-Американская платформа': encode(shape(south_obj['geometry']),south_obj['properties']['source'],
        preferred=[south_obj['properties']['anchor']],outside=[(-70,-18),(-68,-46),(-53,-49)],tolerance=0),
}
if len(sys.argv)>5:
    india = json.loads(Path(sys.argv[5]).read_text())['features'][0]
    assert india['properties']['key']=='indostan-platform'
    entries['Индостанская платформа'] = encode(shape(india['geometry']),
        dict(india['properties']['source'],scope=india['properties']['scopeNote']),
        preferred=[(78.52615,18.35406)],outside=[(86,28),(69,29),(80,7)],tolerance=.022)
for filename, key, label, outside in zip(sys.argv[6:],
        ('australian-platform','antarctic-platform'),
        ('Австралийская платформа','Антарктическая платформа'),
        ([(151.21,-33.87),(147.3,-42.9)],[(-62,-65),(-112,-75)])):
    data = json.loads(Path(filename).read_text())['features'][0]
    attrs = data['properties']
    assert attrs['key']==key
    anchor_data = json.loads(Path(filename.replace('.geometry.geojson','.anchor.geojson')).read_text())['features'][0]
    assert anchor_data['properties']['key']==key
    entries[label] = encode(shape(data['geometry']),dict(attrs['source'],url=attrs['source']['dataset'],records=attrs['sourceRecords'],scope=attrs['scopeNote']),
        preferred=[anchor_data['geometry']['coordinates']],outside=outside,tolerance=0)
existing = json.loads(target.read_text())
assert set(entries)<=set(existing['referenceAnchors'])
existing['schoolOutlines'] = entries
output = json.dumps(existing,ensure_ascii=False,separators=(',',':'))+'\n'
target.write_text(output)
for name, record in entries.items():
    print(name,record['areaKm2'],[len(poly[0])-1 for poly in record['geometry']['coordinates']])
