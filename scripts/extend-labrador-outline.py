"""Trace the approved Labrador map's southern edge, keep Natural Earth coast."""
import hashlib
import json
import math
import re
import subprocess
from pathlib import Path
from osgeo import ogr
ogr.UseExceptions()
ROOT=Path(__file__).resolve().parents[1]
MAP='https://upload.wikimedia.org/wikipedia/commons/0/03/Labrador-Peninsula.PNG'
LAND='https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_10m_land.geojson'
def checked(url,digest):
 data=subprocess.check_output(['curl','-fsSL','--max-time','60',url])
 assert hashlib.sha256(data).hexdigest()==digest,url
 return data
checked(MAP,'68d4b563d859bbc9ab70152b54c1f305c478aaa9f3114dd507f6830763dba751')
raw=checked(LAND,'1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416')
def geom(type_,coordinates):return ogr.CreateGeometryFromJson(json.dumps(dict(type=type_,coordinates=coordinates)))
def polygon(r):return geom('Polygon',[r])
def point(x,y):return geom('Point',[x,y])
def polys(g):
 if g.GetGeometryName()=='POLYGON':
  return [g]
 return [p for i in range(g.GetGeometryCount()) for p in polys(g.GetGeometryRef(i))] if g.GetGeometryName() in ('MULTIPOLYGON','GEOMETRYCOLLECTION') else []
rings=[]
for f in json.loads(raw)['features']:
 g=f['geometry']
 parts=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
 for p in parts:
  r=p[0]
  if any(-59<lon<-55 and 54<lat<61 for lon,lat in r):rings.append(r)
main=polygon(max(rings,key=len))
assert main.IsValid()
coast=max(polys(main.Intersection(polygon([[-88,43],[-52,43],[-52,66],[-88,66],[-88,43]]))),key=lambda p:p.Area())
lon0,lat0,t=map(math.radians,[-113.16834392,57.53830714,-14.68438249])
s0,c0=math.sin(lat0),math.cos(lat0)
ct,st=math.cos(t),math.sin(t)
ox,oy,scale=83.83210455,140.14990096,282.06531384
def fwd(l,p):
 l,p=math.radians(l),math.radians(p);d=l-lon0;cp,sp=math.cos(p),math.sin(p)
 k=math.sqrt(2/(1+s0*sp+c0*cp*math.cos(d)))
 x,y=k*cp*math.sin(d),-k*(c0*sp-s0*cp*math.cos(d))
 return ox+scale*(x*ct+y*st),oy+scale*(-x*st+y*ct)
def inv(x,y):
 x,y=(x-ox)/scale,(y-oy)/scale
 x,y=x*ct-y*st,-(x*st+y*ct)
 rho=math.hypot(x,y); C=2*math.asin(rho/2); co,si=math.cos(C),math.sin(C)
 phi=math.asin(co*s0+y*si*c0/rho)
 lam=lon0+math.atan2(x*si,rho*c0*co-y*s0*si)
 return math.degrees(lam),math.degrees(phi)
# Fit the southern red edge in raster columns 181–215 and extend only into water.
def row(x):return .16134453781512706*x+143.03949579831902
clip=polygon([(158,90),(262,90),(262,row(262)),(158,row(158)),(158,90)])
land=polygon([fwd(x,y) for x,y,*_ in coast.GetGeometryRef(0).GetPoints()])
crop=next(p for p in polys(land.Intersection(clip)) if p.Contains(point(*fwd(-67,55))))
xmin,xmax,ymin,ymax=crop.GetEnvelope()
assert xmin>158 and xmax<262 and ymin>90
ll=polygon([inv(x,y) for x,y,*_ in crop.GetGeometryRef(0).GetPoints()])
simple=ll.SimplifyPreserveTopology(.06)
ring=[[round(y,4),round(x,4)] for x,y,*_ in simple.GetGeometryRef(0).GetPoints()[:-1]]
baked=polygon([(lon,lat) for lat,lon in ring+[ring[0]]])
assert baked.IsValid() and baked.Contains(point(-67,55)) and not baked.Contains(point(-56.88,49.19))
name='Полуостров Лабрадор'
shape=dict(name=name,kind='natural',quality='map-traced',source='https://commons.wikimedia.org/wiki/File:Labrador-Peninsula.PNG',rings=[ring])
p=ROOT/'public/globus/areas.js'
s=p.read_text()
s=re.sub(r'^Object.assign\(shapes,.*?\); // Labrador map southern edge\n','',s,flags=re.M)
anchor='const counts={natural:0,urban:0};'
assert anchor in s
p.write_text(s.replace(anchor,'Object.assign(shapes,'+json.dumps({name:shape},ensure_ascii=False,separators=(',',':'))+'); // Labrador map southern edge\n'+anchor))
print('Labrador',len(ring),'vertices, valid topology, catalogue anchor inside and Newfoundland outside')
