"""Regenerate Grade 6 ocean geometry using GDAL/OGR and Natural Earth."""
import json,sys,hashlib,subprocess
from concurrent.futures import ThreadPoolExecutor,as_completed
from osgeo import ogr,gdal
def fetch(which):
 urls=["https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/"+which+".geojson","https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/"+which+".geojson"]
 with ThreadPoolExecutor() as ex:
  for f in as_completed([ex.submit(subprocess.check_output,["curl","-fsSL","--max-time","25",u]) for u in urls]):
   try:b=f.result()
   except:continue
   sha={"ne_10m_geography_marine_polys":"53f865e8ffa966cdd402145c82c5cd14ee7ce974cd0eb9a3f59f03a4cfd2d66c","ne_10m_land":"1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416"}[which]
   if hashlib.sha256(b).hexdigest()==sha:break
  else:raise RuntimeError("no open Natural Earth source")
 print(which,hashlib.sha256(b).hexdigest(),len(b),flush=True,file=sys.stderr)
 if b.startswith(b"PK"):
  gdal.FileFromMemBuffer("/vsimem/"+which+".zip",b); ds=ogr.Open("/vsizip/vsimem/"+which+".zip/"+which+".shp")
  return [(f.items(),f.GetGeometryRef().Clone()) for f in ds.GetLayer()]
 return [(f["properties"],ogr.CreateGeometryFromJson(json.dumps(f["geometry"]))) for f in json.loads(b)["features"]]

from collections import defaultdict
def pp(g):
 if g.GetGeometryName()=="POLYGON":return [g.Clone()]
 if g.GetGeometryName() in ("MULTIPOLYGON","GEOMETRYCOLLECTION"):
  return [x for q in g for x in pp(q)]
 return []
def U(gs):
 m=ogr.Geometry(ogr.wkbMultiPolygon)
 for g in gs:
  if not g.IsValid():g=g.MakeValid()
  for p in pp(g):m.AddGeometry(p)
 return m.UnionCascaded()
def box(a,b,c,d):
 return ogr.CreateGeometryFromWkt(f"POLYGON (({a} {b},{c} {b},{c} {d},{a} {d},{a} {b}))")
def get(p,k):return next((v for a,v in p.items() if a.lower()==k),None)
def point(x,y):return ogr.CreateGeometryFromWkt(f"POINT ({x} {y})")
marine={get(p,"ne_id"):g for p,g in fetch("ne_10m_geography_marine_polys")}
land=fetch("ne_10m_land")
# Keep the signed longitude hemispheres and polar coastline exactly as the continental dataset.
polarbox=box(-180,-90,180,-60.45)
polarland=U([p.Intersection(polarbox) for _,g in land for p in pp(g) if p.GetEnvelope()[2]<-60.45])
print("Polar land GEOS",polarland.IsValid(),polarland.GetGeometryCount(),flush=True,file=sys.stderr)
d= -60.45
outlines={
 "Тихий океан":([1159115079,1159115099],[(166.066381,180),(-180,-68.077713)]),
 "Атлантический океан":([1159115057,1159115149],[(-68.077713,19.615837)]),
 "Индийский океан":([1159115123],[(19.615837,166.066381)]),
 "Северный Ледовитый океан":([1159115017,1159115359,1159116037,1159117337,1159116253,1159116231,1159115861,1159115695,1159117355],[])
}
limits=box(-180,-90,180,90)
res={}
for n,(ids,sec) in outlines.items():
 baseline=U([marine[i] for i in ids])
 if len(ids)>1:
  # Repairs tiny seams between scale-independent features near equator/shelf margins.
  baseline=baseline.Buffer(.065,8).Buffer(-.065,8).Intersection(limits)
 ext=[box(a,-90,b,d).Difference(polarland) for a,b in sec]
 joined=U([baseline,*ext]).SimplifyPreserveTopology(.09).Intersection(limits)
 assert joined.IsValid()
 rings=[]; polygons=[]
 for p in pp(joined):
  if p.GetArea()<.015:continue
  # The tiny 179.999897 ceiling in NE is an antimeridian representation not a real boundary.
  cooked=[[[round(lat,4), 180 if lon>179.999 else -180 if lon< -179.999 else round(lon,4)] for lon,lat,*_ in q.GetPoints()[:-1]] for q in p]
  if all(len(x)>2 for x in cooked):
   rings.extend(cooked)
   coords=[[(lon,lat) for lat,lon in [*r,r[0]]] for r in cooked]
   polygons.append(ogr.CreateGeometryFromJson(json.dumps({"type":"Polygon","coordinates":coords})))
 assert all(p.IsValid() for p in polygons)
 out=U(polygons)
 pts={"Тихий океан":([(160,20),(-160,20),(179,15),(-179,15),(-120,-70)], [(-120,-85),(20,-30)]),"Атлантический океан":([(-30,20),(-25,-70)],[(-25,-85),(80,-35)]),"Индийский океан":([(80,-16),(80,-65)],[(80,-85),(-30,-20)]),"Северный Ледовитый океан":([(0,84),(179,80),(-179,80),(125,75),(39,75)],[(-172,59),(0,48),(10,60)])}[n]
 print(n,len(polygons),len(rings),sum(len(r) for r in rings),out.GetEnvelope(),[(p,out.Contains(point(*p))) for p in pts[0]],[(p,out.Contains(point(*p))) for p in pts[1]],flush=True,file=sys.stderr)
 assert all(out.Contains(point(*p)) for p in pts[0]) and all(not out.Contains(point(*p)) for p in pts[1])
 res[n]=rings
views={
 "Тихий океан":(-5,-160), "Атлантический океан":(-8,-32),
 "Индийский океан":(-27,82), "Северный Ледовитый океан":(82,0),
}
result={n:dict(name=n,kind="natural",quality="grade6-ocean",antimeridianCut=True,fill=False,
               focus=dict(lat=views[n][0],lon=views[n][1],zoom=1.05),rings=rings)
        for n,rings in res.items()}
print("/* Natural Earth 5.1.2 coastal sectors; see docs/GRADE6_OCEANS.md. */")
print("window.GLOBE_GRADE6_OCEAN_AREAS="+json.dumps(result,ensure_ascii=False,separators=(',',':'))+";")
