#!/usr/bin/env python3
"""Build a school-globe Appalachian coal footprint from USGS East (OFR 2012-1205).

Requires GDAL/OGR Python bindings and the original Coal_fields_USGS shapefile
from the public CORD archive, plus the CORD source regions for independent
scope comparison. No regional or basin polygons are drawn by this script.
"""
from pathlib import Path
import argparse, collections, hashlib, json
from osgeo import ogr, osr
ogr.UseExceptions()
ROOT=Path(__file__).resolve().parent
USGS = 'https://doi.org/10.3133/ofr20121205'
CORD = 'https://doi.org/10.18141/1813861'
PP1708 = 'https://pubs.usgs.gov/pp/1708/ii/downloads/coal/basin_coal_regions/app_coal_regions.shp.htm'
WGS=4326
ALBERS=5070
REGIONS={'Northern Appalachian Region','Central Appalachian Region','Southern Appalachian Region'}
def srs(epsg):
 out=osr.SpatialReference()
 out.ImportFromEPSG(epsg)
 out.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 return out
def tx(geom, old, new):
 clone=geom.Clone()
 old.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 new.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 clone.Transform(osr.CoordinateTransformation(old,new))
 return clone
def polys(geom):
 if geom.GetGeometryName()=='POLYGON':
  if geom.GetArea(): yield geom.Clone()
 else:
  for i in range(geom.GetGeometryCount()):
   yield from polys(geom.GetGeometryRef(i))
def area_union(rows):
 bucket=ogr.Geometry(ogr.wkbMultiPolygon)
 for g in rows:
  if not g.IsValid(): g=g.MakeValid()
  for p in polys(g): bucket.AddGeometry(p)
 u=bucket.UnionCascaded()
 assert u and not u.IsEmpty() and u.IsValid(), 'Invalid or empty union'
 return u
def counts(u):
 rows=list(polys(u))
 return len(rows),sum(p.GetGeometryCount()-1 for p in rows)
def point(x,y):
 p=ogr.Geometry(ogr.wkbPoint)
 p.AddPoint_2D(x,y)
 return p
def norm_geo(g):
 geo=json.loads(g.ExportToJson(options=['COORDINATE_PRECISION=6']))
 rows=geo['coordinates']
 if geo['type']=='Polygon': rows=[rows]
 assert geo['type'] in ('Polygon','MultiPolygon')
 def ring(c, positive):
  a=sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(c,c[1:]))
  if (a>0)!=positive: c=c[::-1]
  assert c[0]==c[-1]
  return c
 for i,p in enumerate(rows):
  rows[i]=[ring(r,j==0) for j,r in enumerate(p)]
 return dict(type='MultiPolygon',coordinates=rows)
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('--input',type=Path,default=ROOT)
 ap.add_argument('--output',type=Path,default=ROOT/'appalachian-coal-basin.geojson')
 args=ap.parse_args()
 coal=args.input/'Coal_fields_USGS.shp'
 cord=args.input/'Coal_Source_Regions_Production_Deliveries_2011_2016.shp'
 assert hashlib.sha256(coal.read_bytes()).hexdigest()=='bb8333e5717bb27a369a9480842787c25b38734ed7f6aafb3d883d12c35e9952'
 assert hashlib.sha256(cord.read_bytes()).hexdigest()=='b20f5c5667ea42e3d69544c4025e92815d371c763b232e23a46e7d7d98acdd31'
 a=ogr.Open(str(coal)); layer=a.GetLayer(0); assert layer.GetFeatureCount()==602
 b=ogr.Open(str(cord)); regions=b.GetLayer(0); assert regions.GetFeatureCount()==109
 chosen=[]; used=[]; R=collections.Counter()
 for f in layer:
  if f['PROVINCE']!='Eastern' or f['NAME']!='Appalachian Region': continue
  assert f['source_org']=='USGS' and f['dataset_na']=='NCRA coal fields'
  R[f['RANK']]+=1
  if 'anthracite' in f['RANK'].lower(): continue
  chosen.append(tx(f.GetGeometryRef(),layer.GetSpatialRef(),srs(ALBERS)))
  used.append(f.GetFID())
 print('USGS Appalachian Region ranks:',dict(R))
 ref={}; eastern_pa=None
 for f in regions:
  if f['Coal_Sourc'] in REGIONS:
   ref[f['Coal_Sourc']]=tx(f.GetGeometryRef(),regions.GetSpatialRef(),srs(ALBERS))
  elif f['Coal_Sourc']=='Pennsylvania Anthracite Region':
   eastern_pa=tx(f.GetGeometryRef(),regions.GetSpatialRef(),srs(ALBERS))
 assert set(ref)==REGIONS and eastern_pa is not None
 u=area_union(chosen)
 ref_u=area_union(ref.values())
 print('original records',len(used),'parts/holes',counts(u),'m2',u.GetArea(),'reference m2',ref_u.GetArea())
 print('reference-only m2',ref_u.Difference(u).GetArea(),'source-only m2',u.Difference(ref_u).GetArea())
 print('three-region coverage',[(n, g.Intersection(u).GetArea()/g.GetArea()) for n,g in ref.items()])
 print('separate anthracite overlap m2',u.Intersection(eastern_pa).GetArea())
 for tol in (750,500,350,250,100,50,10,0):
  sim=u.SimplifyPreserveTopology(tol) if tol else u.Clone()
  if not sim.IsValid() or counts(sim)!=counts(u): continue
  measured=sim.SymDifference(u).GetArea()/u.GetArea()
  if measured>0.01: continue
  result=norm_geo(tx(sim,srs(ALBERS),srs(WGS)))
  check=ogr.CreateGeometryFromJson(json.dumps(result))
  if not check or not check.IsValid() or counts(check)!=counts(u): continue
  break
 else: raise ValueError('unable to retain valid topology and parts/holes')
 print('simplification',tol,'symmetric difference',measured,'bounds',check.GetEnvelope())
 print('vertices',sum(len(r) for p in result['coordinates'] for r in p))
 for name, coord in {
  'existing catalogue anchor':(-82.7,37.5),'central alternate':(-82.2,37.8),
  'Pittsburgh':(-80,40.44),'Logan WV':(-81.99,37.85),
  'Hazard KY':(-83.19,37.25),'Cumberland KY':(-82.99,36.98),
  'Jasper AL':(-87.28,33.83),'Jasper TN':(-85.63,35.07),
  'eastern anthracite Scranton':(-75.665,41.41), 'New York City':(-74.0,40.71),
  'Knoxville':(-83.92,35.96),'Nashville':(-86.78,36.16)
 }.items():
  print('control',name,coord,check.Contains(point(*coord)))
 props={'name': 'Appalachian coal basin','source':USGS,'source_archive':CORD,
        'scope_reference':PP1708,'scope':'USGS Appalachian Region coal fields; anthracite excluded',
        'source_record_count':len(used),'simplification_m':tol}
 fc=dict(type='FeatureCollection',features=[dict(type='Feature',properties=props,geometry=result)])
 args.output.write_text(json.dumps(fc,ensure_ascii=False,separators=(',',':'))+'\n')
 print('output SHA256',hashlib.sha256(args.output.read_bytes()).hexdigest())
if __name__=='__main__': main()

