"""Extract inside-polygon label candidates for the exact Zenodo 6586972 edition.

Usage: python scripts/prepare-tectonic-label-points.py /path/to/plates.shp /tmp/label-points.json
Requires pyshp and Shapely >= 2.1. The raw geometries are intermediate, not shipped.
Follow with scripts/build-tectonic-labels.cjs to verify spherical membership.
"""
import math,json,re,collections,sys,hashlib
from pathlib import Path
import shapefile
from shapely import unary_union,make_valid,orient_polygons,affinity
from shapely.geometry import shape, Point,Polygon,MultiPolygon
from shapely.ops import polylabel
def polys(g):
 if isinstance(g,Polygon):return [g]
 if hasattr(g,'geoms'):return [p for y in g.geoms for p in polys(y)]
 return []
def unit(pt):
 a,b=map(math.radians,pt);c=math.cos(b)
 return c*math.cos(a),c*math.sin(a),math.sin(b)
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def determinant(a,b,c):
 return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
def ring_area(ring):
 coords=[unit(pt) for pt in ring.coords[:-1]]
 a=coords[0]
 return sum(2*math.atan2(determinant(a,b,c),1+dot(a,b)+dot(b,c)+dot(c,a)) for b,c in zip(coords[1:],coords[2:]))
def steradians(polygon):
 return abs(ring_area(polygon.exterior))-sum(abs(ring_area(r)) for r in polygon.interiors)
def encode(g):
 return {'type':'MultiPolygon','coordinates':[[[list(x) for x in r.coords] for r in [p.exterior,*p.interiors]] for p in polys(g)]}
source=Path(sys.argv[1])
output=Path(sys.argv[2])
assert hashlib.sha256(source.read_bytes()).hexdigest()=='36c39d9f3285701f104ec5d5f7ffcd912764fb8cc11d358e52425e95ad176f60'
assert hashlib.sha256(source.with_suffix('.dbf').read_bytes()).hexdigest()=='84047837673777fc52ad8af95455f1cb177f784c001ab6e97f304bb0d65ffaef'
groups=collections.defaultdict(list)
for r in shapefile.Reader(str(source)).iterShapeRecords():
 d=r.record.as_dict(); t=d['plate_type']
 if t in ('microplate','rigid plate'):
  g=shape(r.shape.__geo_interface__)
  groups[(t,d['subplate'])].append((d,g))
print(collections.Counter(t for t,n in groups))
assert collections.Counter(t for t,n in groups)=={'rigid plate':16,'microplate':54}
raw=[]
for (t,n),rows in sorted(groups.items(),key=lambda x:(x[0][0]!='rigid plate',x[0][1])):
 shapes=[g if g.is_valid else make_valid(g) for d,g in rows]
 combined=unary_union([p for g in shapes for p in polys(g)])
 assert combined.is_valid,n
 ps=sorted(polys(orient_polygons(combined)),key=steradians,reverse=True)
 assert len(ps)>0,n
 candidates=[]
 for rank,p in enumerate(ps[:8]):
  rp=p.representative_point()
  scale=max(.065,math.cos(math.radians(rp.y)))
  q=affinity.scale(p,xfact=scale,yfact=1,origin=(0,0))
  inside=polylabel(q,tolerance=.008)
  c=Point(inside.x/scale,inside.y)
  cand=[]
  for pt in (c,rp):
   xy=[round(pt.x,5),round(pt.y,5)]
   if p.contains(Point(*xy)) and xy not in cand:
    dx=q.boundary.distance(Point(xy[0]*scale,xy[1]))
    cand.append(xy)
    candidates.append({'point':xy,'sourceComponent':rank,'clearanceKmApprox':round(111.195*dx,2)})
 assert candidates,n
 row={
  'id':re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-'),
  'name':n,
  'type':t,
  'plateCodes':sorted(set(d['plate_code'] for d,g in rows)),
  'plateIds':sorted(set(d['plate_id'] for d,g in rows)),
  'sourceIds':sorted(set(d['id'] for d,g in rows)),
  'candidates':candidates,
  'geo':encode(orient_polygons(combined))
 }
 raw.append(row)
assert len({r['id'] for r in raw})==70
output.write_text(json.dumps(raw,ensure_ascii=False,separators=(',',':')))
