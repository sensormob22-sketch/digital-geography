"""Reproduce the 13 additional CC BY JRC 2025 agglomeration contours (GDAL/OGR)."""
from hashlib import sha256
from osgeo import ogr,gdal,osr
from pathlib import Path
import subprocess,json,zipfile,io,re
ogr.UseExceptions()
URL='https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_WUP_MTUC_GLOBE_R2025A/V1-1/GHS_WUP_MTUC_GLOBE_R2025A_V1_1_vector.zip'
data=subprocess.check_output(['curl','-fsSL','--max-time','90',URL])
assert sha256(data).hexdigest()=='7f927a52a1f4a833c7c65eb6fd0e1bee86f53e329a8453cb6e04c7459c49acfa'
base='/vsimem/GHS_WUP_MTUC_MT_GLOBE_R2025A_v1_1'
with zipfile.ZipFile(io.BytesIO(data)) as archive:
 for ext in ('.shp','.dbf','.shx','.prj'):
  gdal.FileFromMemBuffer(base+ext,archive.read(base.split('/')[-1]+ext))
ds=ogr.Open(base+'.shp')
l=ds.GetLayer(0)
s=l.GetSpatialRef().Clone()
s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
w=osr.SpatialReference()
w.ImportFromEPSG(4326)
w.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
fwd=osr.CoordinateTransformation(w,s)
rev=osr.CoordinateTransformation(s,w)
root=Path(__file__).resolve().parents[1]
txt=(root/'public/globus/program-nomenclature.js').read_text()
cities=re.findall(r"site\('([^']+)',(-?[\d.]+),(-?[\d.]+),'Городская агломерация','[^']+'\)",txt)
ids={'Дакка':6249,'Сан-Паулу':7303,'Мехико':5439,'Каир':4435,'Пекин':9020,
 'Мумбаи (Бомбей)':7945,'Осака — Кобе — Киото':4490,'Нью-Йорк':8354,'Карачи':2578,
 'Чунцин':8833,'Стамбул':2626,'Киншаса':1854,'Москва':2485}
assert {k for k,_,_ in cities[3:]}==set(ids)
l.SetAttributeFilter("Year = 2025 AND ID_UC_G0 IN ("+','.join(map(str,ids.values()))+")")
items={f.GetField('ID_UC_G0'):f.GetGeometryRef().Clone() for f in l}
assert set(items)==set(ids.values())
def polygons(g):
 t=g.GetGeometryName()
 if t=='POLYGON':
  if g.Area()>0: yield g
 elif t in ('MULTIPOLYGON','GEOMETRYCOLLECTION'):
  for part in g:
   yield from polygons(part)
def point(lon,lat):
 p=ogr.CreateGeometryFromWkt(f'POINT ({lon} {lat})')
 p.Transform(fwd)
 return p
entries={}
for k,a,b in cities[3:]:
 num=ids[k]
 raw=items[num]
 fixed=not raw.IsValid()
 if fixed: raw=raw.MakeValid()
 clean=ogr.Geometry(ogr.wkbMultiPolygon)
 for pg in polygons(raw): clean.AddGeometry(pg)
 assert clean.IsValid() and clean.Contains(point(b,a)),k
 if num==4490: assert all(clean.Contains(point(lon,lat)) for lon,lat in [(135.1956,34.6901),(135.7681,35.0116)])
 wgs=clean.Clone()
 wgs.Transform(rev)
 rings=[]
 model=ogr.Geometry(ogr.wkbMultiPolygon)
 for pg in wgs:
  rec=ogr.Geometry(ogr.wkbPolygon)
  for ring in pg:
   pts=[[round(y,5),round(x,5)] for x,y,*_ in ring.GetPoints()]
   assert pts[-1]==pts[0]
   alt=ogr.Geometry(ogr.wkbLinearRing)
   for y,x in pts: alt.AddPoint_2D(x,y)
   rec.AddGeometry(alt)
   rings.append(pts[:-1])
  model.AddGeometry(rec)
 model.Transform(fwd)
 assert model.IsValid(), k
 delta=clean.SymmetricDifference(model).Area()/1e6
 assert delta < 1 and abs(clean.Area()-model.Area())/1e6<0.1 and model.Contains(point(b,a)),(k,delta)
 print(k,num,len(rings),sum(map(len,rings)),round(clean.Area()/1e6),round(delta,4),fixed)
 entries[k]={'name':k,'kind':'urban','quality':'statistical','source':'https://doi.org/10.2905/1ea967e5-bedc-4cf3-a0b0-3851742ee7e2','license':'https://creativecommons.org/licenses/by/4.0/','year':2025,'sourceID':f'{num}_2025','rings':rings}
dest=root/'public/globus/grade10-urban-outlines.js'
preamble,payload=dest.read_text().split('window.GLOBE_GRADE10_URBAN_OUTLINES=',1)
existing=json.loads(payload.strip().rstrip(';'))
assert {'Джакарта','Дели','Токио'} <= existing.keys()
existing.update(entries)
output=preamble+'window.GLOBE_GRADE10_URBAN_OUTLINES='+json.dumps(existing,ensure_ascii=False,separators=(',',':'))+';\n'
print(len(output.encode()),sha256(output.encode()).hexdigest())
dest.write_text(output)
