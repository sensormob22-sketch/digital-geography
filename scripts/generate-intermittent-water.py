#!/usr/bin/env python3
"""Build local, offline school-globe water geometry from pinned source snapshots.

Source path arrays are [longitude, latitude]; never bridge distinct channels.
The Cooper main-channel cartography is a branched intermittent watercourse, not
an asserted continuously flowing source-to-mouth route. Degree-two source
vertices alone are joined before 0.25-km simplification.
"""
import argparse
import collections
import hashlib
import importlib.util
import json
from pathlib import Path

_helpers=importlib.util.spec_from_file_location('rivers',Path(__file__).with_name('generate-global-river-routes.py'))
_rivers=importlib.util.module_from_spec(_helpers)
_helpers.loader.exec_module(_rivers)

WATER_URL='https://services-ap1.arcgis.com/ypkPEy1AmwPKGNNv/ArcGIS/rest/services/Geofabric_Surface_Hydrology_Cartography/FeatureServer/9'
NE_COMMIT='ca96624a56bd078437bca8184e78163e5039ad19'
NE_URL=f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{NE_COMMIT}/geojson/ne_10m_lakes.geojson'
NE_LICENSE='https://www.naturalearthdata.com/about/terms-of-use/'

def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def bbox(paths):
    p=[v for path in paths for v in path]
    return [min(v[0] for v in p),min(v[1] for v in p),max(v[0] for v in p),max(v[1] for v in p)]

def cooper(folder):
    sourcefiles=['bom-cooper-major.json','bom-cooper-major-tail.json','bom-cooper-major-missing.json']
    idfile=folder/'bom-cooper-ids.json'
    expected=set(json.loads(idfile.read_text())['objectIds'])
    fs={}
    for fname in sourcefiles:
        for f in json.loads((folder/fname).read_text())['features']:
            a=f['attributes'];i=a['OBJECTID']
            assert a['Name']=='COOPER CREEK' and a['Hierarchy']=='Major' and a['Perennial']=='Non Perennial'
            if i in fs:assert fs[i]==f,'Conflicting duplicate source object'
            fs[i]=f
    assert set(fs)==expected and len(fs)==2055
    paths={i:f['geometry']['paths'][0] for i,f in sorted(fs.items())}
    assert all(len(f['geometry']['paths'])==1 for f in fs.values())
    # WGS84 source endpoint identity within 0.11 m (rounding), not proximity
    # snapping. Coordinate union is restricted to fixed six-decimal keys.
    point=lambda p:tuple(round(v,6) for v in p)
    adj=collections.defaultdict(list)
    for i,path in paths.items():
        adj[point(path[0])].append(i);adj[point(path[-1])].append(i)
    visited=set(); merged=[]
    def walk(v,i):
        line=[]
        while i not in visited:
            visited.add(i);p=paths[i]
            if point(p[0])!=v:p=list(reversed(p))
            assert point(p[0])==v
            if line:assert point(line[-1])==point(p[0]);line.extend(p[1:])
            else:line.extend(p)
            v=point(p[-1])
            if len(adj[v])!=2:break
            unused=[x for x in adj[v] if x not in visited]
            if not unused:break
            assert len(unused)==1;i=unused[0]
        if line:merged.append(line)
    for v in sorted(adj):
        if len(adj[v])!=2:
            for i in adj[v]:
                if i not in visited:walk(v,i)
    for i in sorted(paths):
        if i not in visited:walk(point(paths[i][0]),i)
    assert visited==expected
    simplified=[];maxdev=0
    for p in merged:
        simple,d=_rivers.simplify(p,.25)
        # Preserve each real endpoint even for a very short segment.
        assert len(simple)>=2 and simple[0]==list(point(p[0])) and simple[-1]==list(point(p[-1]))
        simplified.append(simple);maxdev=max(maxdev,d)
    assert maxdev<=.25
    return {'rawName':'Река Купер-Крик','name':'Cooper Creek','rank':2,'intermittent':True,'paths':simplified,
            'source':WATER_URL,'sourceLabel':'Geofabric','attribution':'© Commonwealth of Australia (Bureau of Meteorology) 2022 · CC BY 4.0',
            'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/',
            'sources':[{'file':n,'sha256':sha(folder/n)} for n in sourcefiles+['bom-cooper-ids.json']],
            'definition':'Major named non-perennial mapped channels of Cooper Creek in the Lake Eyre basin; discontinuous cartography, not a continuously flowing route. Generalized without linking distinct channels.',
            'validation':{'sourceObjectIds':sorted(expected),'sourceSegmentCount':len(expected),'sourceVertexCount':sum(map(len,paths.values())),
                          'pathCount':len(simplified),'retainedVertices':sum(map(len,simplified)),
                          'sourceNetworkKm':round(sum(f['attributes']['GeodesLen'] for f in fs.values())/1000,3),
                          'simplifiedNetworkKm':round(sum(_rivers.calcpath(p) for p in simplified),3),
                          'maxSimplificationDeviationKm':round(maxdev,4),'bbox':bbox(simplified),
                          'joinPolicy':'Only matching source endpoints rounded to 6 decimals, through degree-two nodes. No bridges between independent paths or dry gaps.'}}

def lakes(folder):
    fn=folder/'lakes.geojson'; fs=json.loads(fn.read_text())['features'];out=[]
    for raw,ident,english,intermittent in [('Озеро Титикака',1159113279,'Titicaca',False),('Озеро Эйр-Норт',1159126091,'Eyre North',True)]:
        f=next(r for r in fs if r['properties']['ne_id']==ident)
        assert f['geometry']['type']=='Polygon' and f['properties']['name_en']==english
        paths=f['geometry']['coordinates'];assert all(p[0]==p[-1] for p in paths)
        out.append({'rawName':raw,'name':english,'rank':1,'intermittent':intermittent,'paths':paths,'polygons':[paths],
                    'source':NE_URL,'sourceLabel':'Natural Earth 1:10m','sourceId':ident,'license':'Public domain','licenseUrl':NE_LICENSE,
                    'sourceSHA256':sha(fn),'validation':{'bbox':bbox(paths),'sourceVertices':sum(map(len,paths))}})
    return out

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-dir',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    data={'crs':'WGS84 [lon,lat]','rivers':[cooper(a.source_dir)],'lakes':lakes(a.source_dir)}
    a.output.write_text('/* Cooper Creek: © Commonwealth of Australia (Bureau of Meteorology) 2022, CC BY 4.0; generalized. Lakes: public-domain Natural Earth 1:10m. See docs/INTERMITTENT_WATER.md. */\nwindow.GLOBE_INTERMITTENT_WATER='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
    print({k:v for k,v in data['rivers'][0]['validation'].items() if k!='sourceObjectIds'})
    print([(x['name'],x['validation']) for x in data['lakes']])

if __name__=='__main__':main()
