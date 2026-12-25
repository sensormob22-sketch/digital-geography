"""Generate named school lake-group outlines from archived Nominatim GeoJSON and OSM relation records.

Input: directory of <group>-<Russian name>.json and relation metadata JSON.
The groups are a school-scale selection of identified principal lakes, not an inventory
of every lake. Coordinates retain island holes; no connecting polygons are generated.
"""
import json, sys, hashlib
from pathlib import Path
from shapely.geometry import shape, mapping
from shapely import set_precision
from pyproj import Geod
GEO=Geod(ellps='WGS84')
groups={'braslav':'Браславские озёра','ushachi':'Ушачские озёра'}
root=Path(sys.argv[1])
rels={x['id']:x for x in json.loads(Path(sys.argv[2]).read_text())['elements']}
output={}
def polygon_list(g):return [g] if g.geom_type=='Polygon' else list(g.geoms)
def sig(g):return sorted(len(x.interiors) for x in polygon_list(g))
for key,name in groups.items():
    lakes=[]
    for p in sorted(root.glob(key+'-*.json')):
        raw=p.read_bytes()
        features=json.loads(raw)['features']
        assert len(features)==1,p
        f=features[0]; props=f['properties']; i=props['osm_id']; rel=rels[i]
        assert props['osm_type']=='relation' and rel['tags']['natural']=='water' and rel['tags']['water']=='lake'
        assert rel['tags']['name']==props['name']
        g=shape(f['geometry']); assert g.is_valid and not g.is_empty
        # ~10 m, retain original ring topology and check change in surface area.
        h=set_precision(g.simplify(.00008,preserve_topology=True),.000001)
        assert h.is_valid and sig(g)==sig(h) and abs(h.area/g.area-1)<.005
        assert h.symmetric_difference(g).area/g.area<.015
        polys=mapping(h)['coordinates']; polys=[polys] if h.geom_type=='Polygon' else polys
        rec=dict(name=p.stem.split('-',1)[1],osmName=props['name'],osmId=i,version=rel['version'],source=f'https://www.openstreetmap.org/relation/{i}',rawSha256=hashlib.sha256(raw).hexdigest(),
                 areaKm2=round(abs(sum(GEO.geometry_area_perimeter(x)[0] for x in polygon_list(h)))/1e6,3),polygons=polys)
        lakes.append(rec)
        print(name,rec['name'],i,'area',rec['areaKm2'],'holes',sum(sig(h)),'area error',round(abs(h.area/g.area-1)*100,3), 'sym diff',round(h.symmetric_difference(g).area/g.area*100,3))
    assert len(lakes)>1 and len({l['osmId'] for l in lakes})==len(lakes)
    output[name]=dict(name=name,lakes=lakes)
data=dict(source='© OpenStreetMap contributors',license='ODbL 1.0',fetchedOn='2026-12-25',groups=output)
s='/* Generated from verified OSM lake relations, ODbL 1.0. See docs/BELARUS_LAKE_GROUPS.md. */\n(function(){\n"use strict";\nconst dataset='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nfor(const group of Object.values(dataset.groups))group.paths=group.lakes.flatMap(l=>l.polygons.flat());\nwindow.GLOBE_BELARUS_LAKE_GROUPS=dataset;\n})();\n'
Path(sys.argv[3]).write_text(s)
