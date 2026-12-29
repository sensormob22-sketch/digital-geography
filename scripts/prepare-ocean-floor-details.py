#!/usr/bin/env python3
"""Generate offshore outlines from published seafloor polygons (WGS 84 [lat,lon]).

Use --update to refresh only the three corrected keys in a local registry;
without --update, emit their JSON object for prepare-pacific-areas.py.
The optional local input files are exact public FeatureServer responses.
"""
import argparse, hashlib, json, subprocess, urllib.parse
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
HARRIS = 'https://data-gis.unep-wcmc.org/server/rest/services/Oceanplus/Geomorphology_of__the_Oceans/FeatureServer/'
GAZETTEER = 'https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/Undersea_Features/FeatureServer/'
HARRIS_CITATION = 'Harris, Macmillan-Lawler, Rupp & Baker (2014), Geomorphology of the oceans, doi:10.1016/j.margeo.2014.01.011, CC BY 4.0'
HARRIS_URL = 'https://bluehabitats.org/?page_id=58'
GAZETTEER_URL = 'https://www.gebco.net/data-products/undersea-feature-names'
GAZETTEER_CITATION = 'IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net'


def fetch(base, layer, query, local):
    if local:
        raw=json.loads(Path(local).read_text())
    else:
        url=base+str(layer)+'/query?'+urllib.parse.urlencode(dict(where=query,outFields='*',f='geojson',outSR=4326,geometryPrecision=5))
        data=subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','90',url])
        raw=json.loads(data)
    assert raw['type']=='FeatureCollection'
    return raw['features']


def select(features, field, expected):
    found=[f for f in features if f['properties'][field]==expected]
    assert len(found)==1, (field,expected)
    return found[0]


def polygon(feature):
    return ogr.CreateGeometryFromJson(json.dumps(feature['geometry']))


def point(lon,lat):
    return ogr.CreateGeometryFromWkt(f'POINT({lon} {lat})')


def bbox(w,s,e,n):
    return ogr.CreateGeometryFromWkt(f'POLYGON(({w} {s},{e} {s},{e} {n},{w} {n},{w} {s}))')


def pack(g):
    assert g.GetGeometryName()=='POLYGON' and g.IsValid()
    rings=[[[round(y,4),round(x,4)] for x,y,*_ in g.GetGeometryRef(i).GetPoints()] for i in range(g.GetGeometryCount())]
    # Rounding cannot be allowed to create a self-intersection in the exported polygon.
    rounded=ogr.CreateGeometryFromJson(json.dumps(dict(type='Polygon',coordinates=[[[x,y] for y,x in r] for r in rings])))
    assert rounded.IsValid() and all(len(r)>3 and r[0]==r[-1] for r in rings)
    return rings


def source_hash(f):
    return hashlib.sha256(json.dumps(f['geometry'],separators=(',',':'),sort_keys=True).encode()).hexdigest()


def result(name,grade,quality,g,source,source_ids):
    return dict(name=name,grade=grade,kind='natural',quality=quality,rings=pack(g),source=source,sourceIds=source_ids)


def build(trench_local=None,basin_local=None,canada_local=None):
    out={}
    # School atlas distinguishes Peru trench from Chile trench. In current GEBCO
    # the latter school feature is named Peru-Chile, ID 2412; ID 592 is a different
    # short feature near Tierra del Fuego. Clip source Harris #26 to the official
    # latitude extent of ID 2412, not to the unrelated ID 592.
    trench=select(fetch(HARRIS,15,'objectid=26',trench_local),'objectid',26)
    assert trench['properties']['geomorphic']=='Trench'
    cropped=polygon(trench).MakeValid().Intersection(bbox(-180,-37.61667,0,-15.83333))
    simp=cropped.SimplifyPreserveTopology(.018)
    assert cropped.IsValid() and simp.IsValid() and simp.GetGeometryName()=='POLYGON'
    assert simp.SymDifference(cropped).GetArea()/cropped.GetArea()<.025
    assert simp.Contains(point(-71.71114,-26.7125))
    out['Чилийский жёлоб']=result('Чилийский жёлоб',7,'documented-trench-area',simp,
        dict(citation=HARRIS_CITATION,licenseUrl='https://creativecommons.org/licenses/by/4.0/',url=HARRIS_URL,
             gazetteer=GAZETTEER_URL,featureId=2412,gazetteerFeatureName='Peru-Chile Trench',
             schoolAtlas='https://geokrav.by/atlas/7_class_continents_and_oceans/60_61',sourceGeometrySha256=source_hash(trench)),[26])

    canada=select(fetch(GAZETTEER,2,'FEATURE_ID=471',canada_local),'FEATURE_ID',471)
    assert canada['properties']['NAME']=='Canada' and canada['properties']['TYPE']=='Basin'
    canada_polygon=polygon(canada)
    assert canada_polygon.IsValid() and canada_polygon.Contains(point(-143.05,77.41))
    out['Канадская котловина']=result('Канадская котловина',7,'documented-basin-area',canada_polygon,
        dict(citation=GAZETTEER_CITATION,licenseUrl=GAZETTEER_URL+'#data-set-acknowledgement',url=GAZETTEER_URL,
             featureId=471,gazetteerFeatureName='Canada Basin',sourceGeometrySha256=source_hash(canada)),[471])

    # Harris #9822 joins (as multipart) separate bathymetric depressions across
    # the North Pacific. Select only the source polygon containing BOTH the
    # curriculum anchor and the ACUF Northeast Pacific Basin gazetteer point.
    # The published polygon represents the physical deep core (5,300 m), not
    # the full broadly interpreted physiographic region. No drawn clipping line.
    ne=select(fetch(HARRIS,1,'objectid=9822',basin_local),'objectid',9822)
    assert ne['properties']['geomorphic']=='Basin' and ne['properties']['depth']==5300
    whole=polygon(ne); assert whole.GetGeometryName()=='MULTIPOLYGON'
    anchors=[point(-150,35),point(-140,20)]
    candidates=[]
    for i in range(whole.GetGeometryCount()):
        part=whole.GetGeometryRef(i)
        # Bounding box filter avoids repairing unrelated western polygons.
        w,e,s,n=part.GetEnvelope()
        if not all(w<=p.GetX()<=e and s<=p.GetY()<=n for p in anchors): continue
        repaired=part.Buffer(0)
        if repaired.GetGeometryName()=='POLYGON' and all(repaired.Contains(p) for p in anchors):
            candidates.append(repaired)
    assert len(candidates)==1
    basin=candidates[0]; simp=basin.SimplifyPreserveTopology(.12)
    assert simp.IsValid() and simp.GetGeometryName()=='POLYGON'
    assert simp.SymDifference(basin).GetArea()/basin.GetArea()<.035 and all(simp.Contains(p) for p in anchors)
    w,e,s,n=simp.GetEnvelope(); assert -180<w<-175 and -135<e<-130 and 9<s<11 and 49<n<51
    out['Северо-Восточная котловина']=result('Северо-Восточная котловина',6,'documented-basin-area',simp,
        dict(citation=HARRIS_CITATION,licenseUrl='https://creativecommons.org/licenses/by/4.0/',url=HARRIS_URL,
             acufUfi=-154712,sourceDepthM=5300,scope='eastern bathymetric core',
             namedGazetteer='https://www.marineregions.org/gazetteer.php?id=18976&p=details',sourceGeometrySha256=source_hash(ne)),[9822])
    return out


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--trench-local');p.add_argument('--basin-local');p.add_argument('--canada-local');p.add_argument('--update',type=Path)
    args=p.parse_args();data=build(args.trench_local,args.basin_local,args.canada_local)
    if args.update:
        prefix,payload=args.update.read_text().split('window.GLOBE_PACIFIC_AREAS=',1)
        old=json.loads(payload.rstrip().rstrip(';'));old.update(data)
        args.update.write_text(prefix+'window.GLOBE_PACIFIC_AREAS='+json.dumps(old,ensure_ascii=False,separators=(',',':'))+';\n')
    else:
        print(json.dumps(data,ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':main()
