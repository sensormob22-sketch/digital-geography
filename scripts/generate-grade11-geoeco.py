"""Generate verified Grade 11 outline data. Requires GDAL/OGR and curl."""
from osgeo import ogr,gdal
import concurrent.futures,hashlib,io,json,subprocess,sys,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlencode
ogr.UseExceptions()
ROOT=Path(sys.argv[1])
NE='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_land.geojson'
ICE='https://services3.arcgis.com/HRuPlEcokYlz4mdz/ArcGIS/rest/services/Iceland_Tectonic_Geology/FeatureServer/1/query?'+urlencode(dict(where="jardhnik IN ('rekb','jadb')",outFields='OBJECTID_1,jardhnik',outSR=4326,f='geojson',geometryPrecision=5))
CONGO='https://grdc.bafg.de/downloads/GRDC_Major_River_Basins_shp.zip'
PROV='https://raw.githubusercontent.com/dhasterok/global_tectonics/main/plates%26provinces/shp/global_gprv.'
QUARRY='https://api.openstreetmap.org/api/0.6/way/886558255/full'
HASH={'dbf':'d0197c31a7eecbe296b9aac628c55412f7b50f597d109d1f6c97cddbac70b44a','prj':'a02a27b1d1982c8516d83398e85a3c8b1aef1713c13ef4d84d7bde17430c07c4','shp':'fb6b56044c7d0052099e5d642f3d77cdda69c9d31ef91a515f3f52221d1b4491','shx':'e13fa1e797cb3990e998ca8edbc527698d5f07637af527e33a56db71a28e6bb6'}
def fetch(u): return subprocess.check_output(['curl','-fsSL','--max-time','55','-A','GeoDigitalResearch/1.0',u])
def point(x,y): return ogr.CreateGeometryFromWkt(f'POINT({x} {y})')
def ogr_geojson(g): return ogr.CreateGeometryFromJson(json.dumps(g))
def parts(g,kind):
 if g.GetGeometryName()==kind: yield g
 elif g.GetGeometryName() in ('MULTIPOLYGON','MULTILINESTRING','GEOMETRYCOLLECTION'):
  for part in g: yield from parts(part,kind)
def pts(line): return [[round(y,5),round(x,5)] for x,y,*_ in line.GetPoints()]
def area(n,g,source,detail,anchor=None,tol=.02):
 before=g if g.IsValid() else g.MakeValid()
 source_parts=list(parts(before,'POLYGON'))
 before=ogr.Geometry(ogr.wkbMultiPolygon)
 for pg in source_parts:
  if pg.Area()>0: before.AddGeometry(pg)
 assert before.IsValid()
 after=before.SimplifyPreserveTopology(tol)
 assert after.IsValid() and not after.IsEmpty()
 assert before.SymDifference(after).Area()/before.Area()<.006
 assert anchor is None or after.Contains(point(*anchor)),n
 rings=[pts(r)[:-1] for p in parts(after,'POLYGON') for r in p]
 assert all(len(rr)>=3 for rr in rings)
 return dict(name=n,kind='natural',quality=detail,source=source,rings=rings)
with concurrent.futures.ThreadPoolExecutor() as e: ne,ic,co,q,*prv=list(e.map(fetch,[NE,ICE,CONGO,QUARRY,*[PROV+ext for ext in HASH]]))
g=next(p for f in json.loads(ne)['features'] for p in parts(ogr_geojson(f['geometry']),'POLYGON') if p.Contains(point(114,1)))
assert g.GetEnvelope()[0]>108 and g.GetEnvelope()[1]<120 and g.GetEnvelope()[2]>-5 and g.GetEnvelope()[3]<8
roots={}
n='Остров Борнео'
roots[n]=area(n,g,'https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/','documented-island-context',(114,1),.012)
assert hashlib.sha256(co).hexdigest()=='24734928860cbb3d5be735ede8e0ad5a34d4cd7df6908e9f448fc07f30c9b9ea'
with zipfile.ZipFile(io.BytesIO(co)) as z:
 for ext in ('.shp','.shx','.dbf','.prj'):
  fn='mrb_basins'+ext
  gdal.FileFromMemBuffer('/vsimem/'+fn,z.read(fn))
ds=ogr.Open('/vsimem/mrb_basins.shp')
l=ds.GetLayer(0); l.SetAttributeFilter('MRBID = 1209')
f=l.GetNextFeature(); assert f and f['RIVERBASIN']=='CONGO' and 3600000<f['SUM_SUB_AR']<3800000 and l.GetNextFeature() is None
n='Бассейн реки Конго'
roots[n]=area(n,f.GetGeometryRef(),'https://mrb.grdc.bafg.de/','documented-hydrobasin',(22,-1),.022)
for ext,blob in zip(HASH,prv):
 assert hashlib.sha256(blob).hexdigest()==HASH[ext]
 gdal.FileFromMemBuffer('/vsimem/himalaya.'+ext,blob)
ds=ogr.Open('/vsimem/himalaya.shp')
l=ds.GetLayer(0); l.SetAttributeFilter('id = 348')
f=l.GetNextFeature(); assert f and f['prov_name']=='Himalayan Orogenic Belt' and l.GetNextFeature() is None
n='Гималайский горный пояс'
roots[n]=area(n,f.GetGeometryRef(),'https://doi.org/10.5281/zenodo.6586972','documented-orogenic-belt',(86,28),.012)
x=ET.fromstring(q); w=x.find('way'); assert w.get('id')=='886558255' and w.get('version')=='2'
tags={t.get('k'):t.get('v') for t in w.iter('tag')}; assert tags['landuse']=='quarry' and tags['operator']=='Codelco Chile'
node={z.get('id'):(float(z.get('lon')),float(z.get('lat'))) for z in x.iter('node')}
p=[node[z.get('ref')] for z in w.iter('nd')]
assert hashlib.sha256(json.dumps(p,separators=(',',':')).encode()).hexdigest()=='75fb5becea1900589f68baa18af71aa62ce410133d94f25c1060370ae5071aa1'
g=ogr_geojson({'type':'Polygon','coordinates':[p]})
n='Карьер Чукикамата'; quarry=area(n,g,'https://www.openstreetmap.org/way/886558255','osm-open-pit',None,.0002)
anchor=g.PointOnSurface(); assert g.Contains(anchor)
quarry['markerAnchor']=[round(anchor.GetY(),5),round(anchor.GetX(),5)]
chosen=json.loads(ic)['features']
assert len(chosen)==92 and {f['properties']['jardhnik'] for f in chosen}=={'rekb','jadb'}
lines=[]
for f in chosen:
 gg=ogr_geojson(f['geometry']).SimplifyPreserveTopology(.012)
 for line in parts(gg,'LINESTRING'):
  a=pts(line); assert len(a)>=2 and all(62<y<68 and -25<x<-13 for y,x in a)
  lines.append(a)
n='Исландская вулканическая зона'
roots[n]=dict(name=n,kind='natural',quality='documented-volcanic-systems',source='https://www.natt.is/en/resources/geospatial-data/geological-maps',license='CC BY 4.0',paths=lines)
n='Эль-Ниньо — экваториальная часть Тихого океана'
roots[n]=dict(name=n,kind='natural',quality='noaa-nino34-monitoring-region',source='https://cpc.ncep.noaa.gov/products/outreach/glossary.shtml',rings=[[[-5,-170],[-5,-120],[5,-120],[5,-170]]],subtitle=['Район наблюдений Niño 3.4','Раён назіранняў Niño 3.4','Niño 3.4 monitoring region'])
# The separately sourced Serengeti–Mara ecosystem boundary is maintained in the
# checked-in output, not fetched as part of this network subset.
existing=ROOT/'public/globus/grade11-geoeco-areas.js'
if existing.is_file():
 payload=existing.read_text().split('window.GLOBE_GRADE11_GEOECO_AREAS=',1)[1]
 ecosystem=json.loads(payload.strip().removesuffix(';')).get('Экосистема Серенгети')
 if ecosystem: roots['Экосистема Серенгети']=ecosystem
s='/* Grade 11: source-based contours and lines; see docs/GRADE11_GEOECOLOGY.md. */\nwindow.GLOBE_GRADE11_GEOECO_AREAS='+json.dumps(roots,ensure_ascii=False,separators=(',',':'))+';\n'
qout='/* © OpenStreetMap contributors ODbL 1.0; see docs/GRADE11_GEOECOLOGY.md. */\nwindow.GLOBE_GRADE11_GEOECO_QUARRY='+json.dumps(quarry,ensure_ascii=False,separators=(',',':'))+';\n'
for name,content in [('grade11-geoeco-areas.js',s),('grade11-geoeco-quarry.js',qout)]:
 print(name,len(content.encode()),hashlib.sha256(content.encode()).hexdigest())
 if '--write' in sys.argv:(ROOT/'public/globus'/name).write_text(content)
