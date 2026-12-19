"""Extract and simplify three Natural Earth mainland peninsula outlines."""
import hashlib,json,re,subprocess
from pathlib import Path
from osgeo import ogr
root=Path(__file__).resolve().parents[1]
url='https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_10m_geography_regions_polys.geojson'
raw=subprocess.check_output(['curl','-fsSL','--max-time','60',url])
assert hashlib.sha256(raw).hexdigest()=='b7b26e50ea917d3696aec87f932def2bf5f890f5770e441d59c162c6f4c92a77'
names={1159104343:'Пиренейский полуостров',1159104329:'Скандинавский полуостров',1159104333:'Аравийский полуостров'}
features={next(v for k,v in f['properties'].items() if k.lower()=='ne_id'):f for f in json.loads(raw)['features']}
def mainland(k):
 rings=features[k]['geometry']['coordinates'][0]
 assert len(rings)==1
 return ogr.CreateGeometryFromJson(json.dumps(dict(type='Polygon',coordinates=rings)))
def limit(lon):
 return 24.382422+(23.006128-24.382422)*(lon-67.81394491141671)/(89.0721080175723-67.81394491141671)
clip=ogr.CreateGeometryFromWkt(f'POLYGON ((65 5,94 5,94 {limit(94)},65 {limit(65)},65 5))')
hind=mainland(1159104327).Intersection(clip)
if hind.GetGeometryName()=='MULTIPOLYGON':
 largest=max(range(hind.GetGeometryCount()),key=lambda i:hind.GetGeometryRef(i).Area())
 hind=hind.GetGeometryRef(largest).Clone()
shapes={n:mainland(k) for k,n in names.items()}
shapes['Полуостров Индостан']=hind
ready={}
for name,shape in shapes.items():
 simple=shape.SimplifyPreserveTopology(.06)
 assert simple.IsValid() and simple.SymmetricDifference(shape).Area()/shape.Area()<.02
 exterior=simple.GetGeometryRef(0).GetPoints()
 ready[name]={'name':name,'kind':'natural','quality':'natural-earth','source':'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-geography-regions/','rings':[[[round(lat,4),round(lon,4)] for lon,lat,*_ in exterior[:-1]]]}
 print(name,len(exterior)-1)
assert set(ready)==set(shapes)
p=root/'public/globus/areas.js'
s=p.read_text()
s=re.sub(r"^add\('Аравийский полуостров'[^\n]+\n",'',s,flags=re.M)
s=re.sub(r"^Object.assign\(shapes,.*?\); // Natural Earth mainland peninsulas\n",'',s,flags=re.M)
old='const counts={natural:0,urban:0};'
assert old in s
p.write_text(s.replace(old,'Object.assign(shapes,'+json.dumps(ready,ensure_ascii=False,separators=(',',':'))+'); // Natural Earth mainland peninsulas\n'+old))
