#!/usr/bin/env python3
"""Build local school outlines with GDAL/GEOS; write output to pacific-areas.js."""
import csv, io, json, math, subprocess, sys, urllib.parse
from pathlib import Path
from osgeo import ogr, osr
ogr.UseExceptions()
osr.UseExceptions()
BLUE='https://data-gis.unep-wcmc.org/server/rest/services/Oceanplus/Geomorphology_of__the_Oceans/FeatureServer/15/query'
SLAB='https://raw.githubusercontent.com/usgs/slab2/f53d627ef36cc6a566c6ccd241f7d931fee8ef63/misc/trenches/trenches_usgs_2017.csv'
ATTR='Harris, Macmillan-Lawler, Rupp & Baker (2014), Geomorphology of the oceans, doi:10.1016/j.margeo.2014.01.011, CC BY 4.0'
GAZ='https://www.gebco.net/data-products/undersea-feature-names'
RING='Тихоокеанское вулканическое (огненное) кольцо'

def fetch(url):
    return subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','35',url]).decode('utf-8')
def norm(lon):
    return (lon+180)%360-180
def spatial(text):
    s=osr.SpatialReference()
    s.SetFromUserInput(text)
    s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return s
WGS=spatial('EPSG:4326')
def polygon_parts(g):
    if g.GetGeometryName()=='POLYGON':
        return [g]
    if g.GetGeometryName() in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):
        return [p for i in range(g.GetGeometryCount()) for p in polygon_parts(g.GetGeometryRef(i))]
    return []
def pack(g):
    return [[[round(y,4),round(norm(x),4)] for x,y,*_ in poly.GetGeometryRef(k).GetPoints()]
            for poly in polygon_parts(g) for k in range(poly.GetGeometryCount())]
def box(bounds):
    x,y,a,b=bounds
    return ogr.CreateGeometryFromWkt(f'POLYGON (({x} {y},{a} {y},{a} {b},{x} {b},{x} {y}))')
def feature(name,grade,quality,rings,source,source_ids):
    assert rings and all(len(r)>3 and r[0]==r[-1] for r in rings),name
    return dict(name=name,grade=grade,kind='natural',quality=quality,rings=rings,source=source,sourceIds=source_ids)
# Clip the bathymetric source at the documented feature envelope.
defs={
    'Марианский желоб': (6,[41,44],(140,11,149.5,24.5),1870),
    'Зондский жёлоб': (7,[13,14,15,21],(100,-12.5,119,-4.5),3017),
}
ids=sorted({n for _,nn,_,_ in defs.values() for n in nn})
url=BLUE+'?'+urllib.parse.urlencode(dict(where='objectid IN ('+','.join(map(str,ids))+')',f='geojson',outFields='objectid',outSR=4326,geometryPrecision=5))
raw=json.loads(fetch(url))
by_id={f['properties']['objectid']:ogr.CreateGeometryFromJson(json.dumps(f['geometry'])) for f in raw['features']}
assert set(by_id)==set(ids)
result={}
for name,(grade,nn,bounds,gebco) in defs.items():
    ext=box(bounds)
    grouped=[]
    for n in nn:
        original=by_id[n]
        assert original.IsValid(), n
        clipped=original.Intersection(ext)
        assert not clipped.IsEmpty() and clipped.IsValid(), n
        simp=clipped.SimplifyPreserveTopology(.018)
        assert simp.IsValid() and not simp.IsEmpty(),n
        err=clipped.SymDifference(simp).GetArea()/clipped.GetArea()
        assert err<.08,(n,err)
        grouped+=pack(simp)
    proof=dict(citation=ATTR,licenseUrl='https://creativecommons.org/licenses/by/4.0/',url='https://bluehabitats.org/?page_id=58',gazetteer=GAZ,featureId=gebco)
    result[name]=feature(name,grade,'documented-trench-area',grouped,proof,nn)
# Schematic display area around selected subduction axes, not a physical boundary.
arcs=('sam','cam','cas','alu','kur','izu','phi','sum','png','sol','van','ker')
rows={k:[] for k in arcs}
for row in csv.DictReader(io.StringIO(fetch(SLAB))):
    k=row.get('slab')
    if k not in rows:
        continue
    lon,lat=float(row['lon']),float(row['lat'])
    if k=='sum' and (lat>3 or lon<93):
        continue
    rows[k].append((lon,lat))
def distance(p,q):
    def rad(v): return math.radians(v)
    a,b=map(rad,(p[1],q[1]))
    a0=math.sin((b-a)/2)**2+math.cos(a)*math.cos(b)*math.sin(rad(norm(q[0]-p[0]))/2)**2
    return 12742*math.asin(math.sqrt(min(1,a0)))
def pieces(points):
    out=[]
    for p in points:
        if not out or distance(out[-1][-1],p)>220:
            out.append([])
        out[-1].append(p)
    return [piece for piece in out if len(piece)>=4 and sum(distance(a,b) for a,b in zip(piece,piece[1:]))>=100]
def band(points):
    center=points[len(points)//2]
    s=spatial(f'+proj=aeqd +lat_0={center[1]} +lon_0={norm(center[0])} +datum=WGS84 +units=m +no_defs')
    a=osr.CoordinateTransformation(WGS,s)
    b=osr.CoordinateTransformation(s,WGS)
    line=ogr.Geometry(ogr.wkbLineString)
    for lon,lat in points:
        x,y,*_=a.TransformPoint(norm(lon),lat)
        line.AddPoint_2D(x,y)
    assert line.Length()>95_000
    border=line.Buffer(280_000,8).SimplifyPreserveTopology(15_000)
    assert border.IsValid() and not border.IsEmpty()
    assert border.Transform(b)==0
    return pack(border)
ring=[]
for k in arcs:
    parts=pieces(rows[k])
    assert parts,k
    for part in parts:
        ring+=band(part)
assert len(ring)>=12 and sum(len(r) for r in ring)<1800
result[RING]=feature(RING,6,'schematic-volcanic-belt',ring,
    dict(citation='Hayes et al. (2018), USGS Slab2 (CC0), generalized display corridor',
         url='https://pubs.usgs.gov/gip/dynamic/fire.html',axis='https://doi.org/10.5066/F7PV6JNV',licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/'),arcs)
result[RING]['focus']=dict(lon=-171,lat=21,zoom=1.02)
# Refresh the corrected Chile trench and both catalogued ocean basins.
result.update(json.loads(subprocess.check_output([sys.executable,str(Path(__file__).with_name('prepare-ocean-floor-details.py'))])))
print('/* '+ATTR+'; data reduced and clipped. USGS Slab2 CC0, doi:10.5066/F7PV6JNV. IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net. See docs/PACIFIC_AREAS.md. */')
print('window.GLOBE_PACIFIC_AREAS='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';')
