#!/usr/bin/env python3
"""Dissolve published province polygons into two documented regional approximations."""
import sys,json,hashlib
from pathlib import Path
from osgeo import ogr,osr
from pyproj import Geod
ogr.UseExceptions()

SOURCEPATH=Path(sys.argv[1]); DEST=Path(sys.argv[2])
SHAS={"shp":"5e38da12c06b049c7f6b0e71627c1684be856e8847ce098dc963387b055d2f86",
 "dbf":"e46de86204d99fe13fe37a90c58f66fdf2b5891f156d0f56310c832e782a37ec",
 "shx":"c872f81eebb006d6b2d9177fdec0a85b287616505608b380255a9905d37473e7",
 "prj":"a02a27b1d1982c8516d83398e85a3c8b1aef1713c13ef4d84d7bde17430c07c4"}
for ext,digest in SHAS.items():
 assert hashlib.sha256((SOURCEPATH/f'global_gprv.{ext}').read_bytes()).hexdigest()==digest
dataset=ogr.Open(str(SOURCEPATH/'global_gprv.shp'))
layer=dataset.GetLayer()
GEO=Geod(ellps='WGS84')
srs={}
def crs(e):
 if e not in srs:
  obj=osr.SpatialReference();obj.ImportFromEPSG(e);obj.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);srs[e]=obj
 return srs[e]
def pts(x,y):return ogr.CreateGeometryFromWkt(f'POINT ({x} {y})')
def polygons(g):
 if g.GetGeometryName()=='POLYGON': yield g
 elif g.GetGeometryName() in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):
  for i in range(g.GetGeometryCount()):
   yield from polygons(g.GetGeometryRef(i))
def ringarea(p,i):
 temp=ogr.Geometry(ogr.wkbPolygon);temp.AddGeometry(p.GetGeometryRef(i));return abs(temp.GetArea())
def run(key,labels,ids,epsg,notes,refs,controls):
 mp=ogr.Geometry(ogr.wkbMultiPolygon); used=[]
 forward=osr.CoordinateTransformation(crs(4326),crs(epsg))
 reverse=osr.CoordinateTransformation(crs(epsg),crs(4326))
 layer.ResetReading()
 for f in layer:
  if f['id'] not in ids: continue
  used.append({'id':f['id'],'name':f['prov_name'],'type':f['prov_type'],'group':f['prov_group'],'lastOrogen':f['lastorogen']})
  g=f.GetGeometryRef().Clone()
  g.Transform(forward)
  if not g.IsValid():g=g.MakeValid()
  for p in polygons(g): mp.AddGeometry(p)
 assert set(r['id'] for r in used)==set(ids)
 merged=mp.UnionCascaded()
 assert merged.IsValid() and not merged.IsEmpty()
 clean=ogr.Geometry(ogr.wkbMultiPolygon);tiny=0
 for p in polygons(merged):
  dest=ogr.Geometry(ogr.wkbPolygon)
  dest.AddGeometry(p.GetGeometryRef(0))
  for i in range(1,p.GetGeometryCount()):
   if ringarea(p,i)<100.0: tiny+=1
   else: dest.AddGeometry(p.GetGeometryRef(i))
  clean.AddGeometry(dest)
 assert clean.IsValid()
 simple=clean.SimplifyPreserveTopology(1500)
 assert simple.IsValid()
 assert abs(simple.GetArea()/merged.GetArea()-1)<.005
 simple.Transform(reverse)
 # Reprojected chords near the polar coast can create a minute crossing
 # in geographic (planar) validation. Extract the polygonal repair only.
 repaired=not simple.IsValid()
 if repaired:
  fixed=simple.MakeValid()
  simple=ogr.Geometry(ogr.wkbMultiPolygon)
  for p in polygons(fixed):
   if p.GetArea()>1e-6:simple.AddGeometry(p)
 model=json.loads(simple.ExportToJson(options=['COORDINATE_PRECISION=8']))
 rounded=ogr.CreateGeometryFromJson(json.dumps(model))
 if not rounded.IsValid():
  repaired=True
  rounded=rounded.Buffer(0)
  model=json.loads(rounded.ExportToJson(options=['COORDINATE_PRECISION=8']))
 if model['type']=='Polygon':model={'type':'MultiPolygon','coordinates':[model['coordinates']]}
 assert model['type']=='MultiPolygon'
 area=0
 for poly in model['coordinates']:
  for i,ring in enumerate(poly):
   lng,lat=zip(*ring)
   assert all(abs(a[0]-b[0])<180 for a,b in zip(ring,ring[1:])), 'Unsplit antimeridian'
   a,_=GEO.polygon_area_perimeter(lng,lat)
   if (a>0)!=(i==0): ring.reverse(); a=-a
   area+=a/1e6
 display=ogr.CreateGeometryFromJson(json.dumps(model));assert display.IsValid()
 for lon,lat,state in controls.values():assert bool(display.Contains(pts(lon,lat)))==state,(key,lon,lat,state)
 reference=clean.PointOnSurface();reference.Transform(reverse)
 xy=[round(reference.GetX(),5),round(reference.GetY(),5)]
 assert display.Contains(pts(*xy))
 src={'citation':'Hasterok, Halpin, Collins, Hand, Kreemer, Gard, and Glorie (2022)',
 'dataset':'https://zenodo.org/records/6586972','articleDoi':'10.1016/j.earscirev.2022.104069',
 'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/',
 'authorMirrorCommit':'0702a816c1fc48d5a58eab172aa408ad2dad2444','sourceSha256':SHAS,'checksAgainst':refs}
 meta={'key':key,'labels':labels,'source':src,'sourceRecords':used,'scopeNote':notes,
 'changes':f'Union in EPSG:{epsg}, fill only numeric holes below 100 square metres, simplify at 1.5 km, repair tiny planar chord crossings after inverse projection if present, round coordinates to eight decimals and normalize RFC 7946 winding. Portions retain author model limits, including any continental extensions offshore; neither modern continent mask nor plate boundaries used.',
 'stats':{'planarValidityRepairAfterProjection':repaired,'geodesicAreaKm2':round(area,2),'polygonCount':len(model['coordinates']), 'tinyNumericHolesOmitted':tiny,
 'vertexCount':sum(len(ring) for p in model['coordinates'] for ring in p),'containsControls':{k:v[2] for k,v in controls.items()}}}
 for kind,g in [('geometry',model),('anchor',{'type':'Point','coordinates':xy})]:
  (DEST/f'{key}.{kind}.geojson').write_text(json.dumps({'type':'FeatureCollection','features':[{'type':'Feature','id':key,'properties':meta,'geometry':g}]},ensure_ascii=False,indent=2)+'\n')
 print(key,meta['stats'],xy)
run('australian-platform',{'ru':'Австралийская платформа','be':'Аўстралійская платформа','en':'Australian Platform'},
 {365,366,368,369,373,383,385,391,397,398,399,400,401,403,413,414,416,417},3577,
 'Generalized union of the western, northern and southern Precambrian Australian provinces and old intervening orogens that form the main Australian continental core. The Tasmanides, Adelaide Rift, Tasmania, external passive shelf and oceanic plate are not included. Selection reflects a school-scale old-platform grouping, not a feature named Australian Platform in the source.',
 ['https://doi.org/10.1038/s41598-018-34748-2 Fig. 1','https://doi.org/10.1029/2023GC011066 Fig. 1',
 'https://doi.org/10.26186/149663'],
 {'Perth':(115.86,-31.95,True),'Darwin':(130.84,-12.46,True),'Alice Springs':(133.88,-23.7,True),
 'Uluru':(131.04,-25.34,True),'Sydney':(151.21,-33.87,False),'Melbourne':(144.96,-37.81,False),
 'Tasmania':(147,-42,False),'Brisbane':(153.03,-27.47,False),'catalogue anchor':(131,-24,True)})
run('antarctic-platform',{'ru':'Антарктическая платформа','be':'Антарктычная платформа','en':'Antarctic Platform'},
 {93,94,96,107,112,113,116,117,119,120,121,122,864,865,866,867,868,869,870,871,872,873,874,875,876,877,880,884,887,890,891},3031,
 'Generalized union of East Antarctic old continental crust in the Hasterok model: cores, older intervening terranes, and narrow intracratonic rifts inside the East Antarctic assembly. Excludes younger Ross/Transantarctic orogen, South Polar Basin, West Antarctic Rift, Antarctic Peninsula and passive shelves. Subglacial delineation is a geophysical inference, not an exposed-rock map or the Antarctic Plate.',
 ['https://doi.org/10.1029/2020GL091576','https://doi.org/10.1029/2019GL083453','https://doi.org/10.1038/s41598-018-34748-2 Fig. 1'],
 {'Vostok':(106.84,-78.46,True),'Dome Fuji':(39.7,-77.31,True),'Dome C':(123.35,-75.1,True),
 'Transantarctic Mountains':(161,-78.1,False),'West Antarctic':(-104,-80,False),'Peninsula':(-65,-67,False),
 'South Pole basin':(0,-90,False),'catalogue anchor':(90,-80,True)})
