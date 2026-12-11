"""Build the three local detail levels from exact Zenodo 6586972 shapefiles.

Usage: python scripts/prepare-tectonic-geometry.py /path/to/plates-and-provinces OUTPUT
Requires Shapely >= 2.1 and pyshp. Input files are never committed.
"""
import sys,math,json
from pathlib import Path
import shapefile
from shapely import unary_union,set_precision,orient_polygons
from shapely.geometry import shape, Point, MultiPolygon, LineString
from shapely.validation import explain_validity
directory=Path(sys.argv[1])
output=Path(sys.argv[2])
f=shapefile.Reader(str(directory/'plates'))
labels={'Eurasian':'Евразийская литосферная плита','Pacific':'Тихоокеанская литосферная плита'}
raw={}
info={}
for name in labels:
 q=[(x.record.as_dict(),shape(x.shape.__geo_interface__)) for x in f.iterShapeRecords() if x.record.as_dict()['subplate']==name and x.record.as_dict()['plate_type']=='rigid plate']
 raw[name]=unary_union([g for d,g in q])
 assert raw[name].is_valid
 info[name]={'plate_code':q[0][0]['plate_code'],'sourcePartIds':[d['id'] for d,g in q], 'sourceCombinedKm2':round(sum(d['area'] for d,g in q))}
f=shapefile.Reader(str(directory/'boundaries'))
lines=[]
for x in f.iterShapeRecords():
 d=x.record.as_dict()
 q=shape(x.shape.__geo_interface__)
 for g in (q.geoms if q.geom_type=='MultiLineString' else [q]):
  assert g.geom_type=='LineString' and g.is_valid
  lines.append((d,g))
print('source',len(f),'line subparts',len(lines))
def fmt_pt(pt):
 return [round(x,4) or 0 for x in pt]
def lines_payload(row):
 return {'type':'MultiLineString','coordinates':row}
def poly_payload(poly):
 if poly.geom_type=='Polygon':poly=MultiPolygon([poly])
 return {'type':'MultiPolygon','coordinates':[[[fmt_pt(z) for z in r.coords] for r in [p.exterior,*p.interiors]] for p in poly.geoms]}
def get_subparts(p):
 return list(p.geoms) if p.geom_type=='MultiPolygon' else [p]
def check_edge(points):
 assert all(math.isfinite(x) and math.isfinite(y) and -180<=x<=180 and -90<=y<=90 for x,y in points)
 assert all(abs(a[0]-b[0])<=180 for a,b in zip(points,points[1:]))
def ring_dir(coords):
 return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(coords,coords[1:]))
levels=[]
for rank,tol in zip(('low','mid','high'),(.25,.07,.015)):
 objects={}
 selected={v:[] for v in labels.values()}
 segments=[]
 for d,g in lines:
  p=g.simplify(tol,preserve_topology=True)
  pts=[]
  for z in p.coords:
   pt=fmt_pt(z)
   if not pts or pts[-1]!=pt:pts.append(pt)
  assert len(pts)>=2
  check_edge(pts);assert LineString(pts).is_valid
  segments.append(pts)
  for n in labels:
   if n in [d.get('plate1'),d.get('plate2')]:selected[labels[n]].append(pts)
 for name,source in raw.items():
  g=orient_polygons(set_precision(source.simplify(tol,preserve_topology=True),grid_size=.0001))
  assert len(get_subparts(g))==len(get_subparts(source))
  assert sum(len(p.interiors) for p in get_subparts(g))==sum(len(p.interiors) for p in get_subparts(source))
  gjson=poly_payload(g)
  for p in gjson['coordinates']:
   for i,z in enumerate(p):
    assert z[0]==z[-1]
    check_edge(z);assert (ring_dir(z)>0)==(i==0)
  geom=shape(gjson)
  assert geom.is_valid, explain_validity(geom)
  assert source.symmetric_difference(geom).area/source.area<.01
  print(rank,name,'source/delta planar %',round(source.symmetric_difference(geom).area/source.area*100,3),'components/holes',len(get_subparts(geom)),[len(p.interiors)for p in get_subparts(geom)])
  points={'Pacific':[(179.8,0),(-179.8,0),(-150,0)],'Eurasian':[(90,60),(25,57),(75,80)]}
  assert all(geom.covers(Point(*pt)) for pt in points[name]), (rank,name,[(pt,source.covers(Point(*pt)),geom.distance(Point(*pt))) for pt in points[name]])
  objects[labels[name]]=gjson
 print(rank,'vertex counts poly/lines',sum(len(r) for g in objects.values() for p in g['coordinates'] for r in p),sum(map(len,segments)),[len(x) for x in selected.values()])
 assert not shape(objects[labels['Pacific']]).intersects(shape(objects[labels['Eurasian']]))
 levels.append({'level':rank,'simplifyDegrees':tol,'objects':objects,'boundaries':lines_payload(segments),'selectedBoundaries':{name:lines_payload(paths) for name,paths in selected.items()}})

# Actual DBF IDs from the versioned Zenodo record, NOT row ordinals.
# See docs/TECTONIC_LAYER.md for geographic rationale and excluded classes.
selected_belts={
 'Тихоокеанский складчатый пояс':[265,569,579,718,719,736,738,900],
 'Альпийско-Гималайский складчатый пояс':[12,454,25,61,535,536,356,348,247,793],
 'Урало-Монгольский складчатый пояс':[519,128,181,194,215,245,272,190,191,216],
}
pr=shapefile.Reader(str(directory/'global_gprv'))
wanted={id for ids in selected_belts.values() for id in ids}
by_id={}
for item in pr.iterShapeRecords():
 id=item.record['id']
 if id in wanted:
  assert id not in by_id, id
  by_id[id]=item
assert set(by_id)==wanted
source_belts={}
belt_metadata={}
for label,ids in selected_belts.items():
 members=[]
 metadata=[]
 for id in ids:
  item=by_id[id]; fields=item.record.as_dict()
  assert fields['prov_type']=='orogenic belt', fields
  component=shape(item.shape.__geo_interface__)
  assert component.is_valid and not component.is_empty, fields
  members.append(component)
  metadata.append({'id':id,'sourceName':fields['prov_name'],'sourceType':fields['prov_type']})
 # Dissolve only real shared edges. Do not buffer or bridge disjoint provinces.
 geom=unary_union(members)
 assert geom.is_valid and geom.geom_type in ('Polygon','MultiPolygon')
 source_belts[label]=geom
 belt_metadata[label]={'components':metadata,'connectedParts':len(get_subparts(geom)),
  'classroomGrouping':True,'labelPoints':[[round(p.representative_point().x,4),round(p.representative_point().y,4)]
   for p in sorted(get_subparts(geom),key=lambda p:p.area,reverse=True)]}
for detail in levels:
 for label,g in source_belts.items():
  tolerance=detail['simplifyDegrees']
  cap={'low':.026,'mid':.011,'high':.003}[detail['level']]
  for attempt in range(12):
   g2=orient_polygons(set_precision(g.simplify(tolerance,preserve_topology=True),grid_size=.0001))
   same_topology=len(get_subparts(g2))==len(get_subparts(g)) and sum(len(p.interiors) for p in get_subparts(g2))==sum(len(p.interiors) for p in get_subparts(g))
   if same_topology and g2.is_valid and g.symmetric_difference(g2).area/g.area<cap:break
   tolerance/=2
  else:raise ValueError((label,detail['level'],'Failed topology/area tolerance'))
  detail.setdefault('effectiveBeltToleranceDegrees',{})[label]=tolerance
  gj=poly_payload(g2)
  for p in gj['coordinates']:
   for j,ring in enumerate(p):
    assert ring[0]==ring[-1] and (ring_dir(ring)>0)==(j==0)
    check_edge(ring)
  derived=shape(gj)
  error=g.symmetric_difference(derived).area/g.area
  assert derived.is_valid and error<cap, (label,error)
  detail['objects'][label]=gj
  print(detail['level'],label,len(gj['coordinates']),'parts',round(error*100,3),'% planar sym.diff.')
res={
 'source':{'citation':'Hasterok, Halpin, Collins, Hand, Kreemer, Gard, Glorie (2022), New Maps of Global Geological Provinces and Tectonic Plates',
 'doi':'10.1016/j.earscirev.2022.104069','dataset':'https://zenodo.org/records/6586972','datasetDoi':'10.5281/zenodo.6586972',
 'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','dateRetrieved':'2026-12-11'},
 'selection':{'plates':info,'belts':belt_metadata},
 'levels':levels
}
payload=json.dumps(res,ensure_ascii=False,separators=(',',':'))+'\n'
assert len(payload.encode())<1_400_000
output.write_text(payload)
print('payload bytes',len(payload.encode()))
