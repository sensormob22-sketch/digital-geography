#!/usr/bin/env python3
"""Build a documented peninsular platform approximation from USGS source polygons."""
import json,sys,hashlib
from pathlib import Path
from osgeo import ogr
from pyproj import Geod
ogr.UseExceptions()
IN=Path(sys.argv[1]); OUT=Path(sys.argv[2])
KEY='indostan-platform'
SELECTED={8003:'Indian Shield',8030:'Chindwara',8031:'Satpura_Brahmani',8032:'Damodar',8033:'Pranhita-Godavari'}
SOURCE={'citation':'Wandrey, C.J. and Law, B.E. (1998), USGS Open-File Report 97-470-C, Geologic Province dataset',
'url':'https://doi.org/10.3133/ofr97470C',
'license':'USGS public domain','licenseUrl':'https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits',
'gis':'https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/South_Asia_Geology/FeatureServer/0',
'gisItem':'83d175a778a8402dae309c1e3d94f655',
'query':"where=CODE%20IN%20(8003%2C8030%2C8031%2C8032%2C8033)&outFields=NAME,CODE,OBJECTID&returnGeometry=true&outSR=4326&f=geojson",
'downloadSha256':hashlib.sha256(IN.read_bytes()).hexdigest(),
'downloadQuery':'where=1%3D1&outFields=NAME,CODE,OBJECTID&returnGeometry=true&outSR=4326&f=geojson',
'crossCheck':'https://doi.org/10.1002/2016JB012948'}
ds=ogr.Open(str(IN)); layer=ds.GetLayer()
mp=ogr.Geometry(ogr.wkbMultiPolygon)
r={}
for f in layer:
 c=f['CODE']
 if c not in SELECTED: continue
 assert c not in r and f['NAME']==SELECTED[c]
 g=f.GetGeometryRef().Clone()
 assert g.IsValid()
 if g.GetGeometryName()=='POLYGON': mp.AddGeometry(g)
 else:
  assert g.GetGeometryName()=='MULTIPOLYGON'
  for i in range(g.GetGeometryCount()): mp.AddGeometry(g.GetGeometryRef(i))
 r[c]=f['OBJECTID']
assert r.keys()==SELECTED.keys()
o=mp.UnionCascaded()
assert o.IsValid() and not o.IsEmpty()
out=json.loads(o.ExportToJson(options=['COORDINATE_PRECISION=5']))
if out['type']=='Polygon':out={'type':'MultiPolygon','coordinates':[out['coordinates']]}
assert out['type']=='MultiPolygon'
area=0; geod=Geod(ellps='WGS84')
for p in out['coordinates']:
 for i,ring in enumerate(p):
  lng,lat=zip(*ring)
  a,_=geod.polygon_area_perimeter(lng,lat)
  if (a>0)!=(i==0): ring.reverse(); a=-a
  area+=a/1e6
d=ogr.CreateGeometryFromJson(json.dumps(out))
assert d.IsValid() and not d.IsEmpty()
p=d.PointOnSurface()
xy=[round(p.GetX(),5),round(p.GetY(),5)]
def point(x,y):return ogr.CreateGeometryFromWkt(f'POINT ({x} {y})')
assert d.Contains(point(*xy)) and o.Contains(point(*xy))
controls={'Pune under Deccan Trap basalt':(73.85,18.52,True),'Aurangabad under Deccan Trap basalt':(75.34,19.88,True),
 'Vindhyan cover':(79.8,24.4,True),'Cuddapah cover':(78.8,14.48,True),'Damodar coal basin':(86.42,23.75,True),
 'Satpura interior':(78.43,22.17,True),'Himalayan foreland at Varanasi':(82.98,25.32,False),
 'Sri Lanka (separate source province)':(80.63,7.29,False),'Indian ocean (not lithospheric plate)':(73,5,False)}
assert all(bool(d.Contains(point(x,y)))==expected for x,y,expected in controls.values())
meta={'key':KEY,'labels':{'ru':'Индостанская платформа','be':'Індастанская платформа','en':'Indian Platform'},
 'source':SOURCE,'sourceRecords':[{'code':k,'name':v,'objectId':r[k]} for k,v in SELECTED.items()],
 'scopeNote':'Generalized extent of the main stable peninsular Indian bulk derived from the USGS geographic Indian Shield province (which already spans several Precambrian cover basins and Deccan basalt cover) and four adjoining/inner Gondwana sedimentary basins. Not a polygon of exposed Precambrian rocks, not the Indian lithospheric plate and not a USGS feature named Indian Platform. It does not interpret the offshore areas, northern foredeep or separate Sri Lanka province as part of this approximation.',
 'changes':'Dissolved shared boundaries without interpolation; coordinates rounded to five decimals; GeoJSON RFC 7946 winding.',
 'stats':{'geodesicAreaKm2':round(area,2),'polygonCount':len(out['coordinates']),
 'vertexCount':sum(len(ring) for p in out['coordinates'] for ring in p),'containsControls':{k:v[2] for k,v in controls.items()}}}
for name,g in [('geometry',out),('anchor',{'type':'Point','coordinates':xy})]:
 doc={'type':'FeatureCollection','features':[{'type':'Feature','id':KEY,'properties':meta,'geometry':g}]}
 (OUT/f'{KEY}.{name}.geojson').write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
print(meta['stats'],xy)
