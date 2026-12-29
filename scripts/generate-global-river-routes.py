import json,collections,heapq,math,hashlib
from pathlib import Path
R=6371.0088
def dist(a,b):
 lon1,lat1=map(math.radians,a);lon2,lat2=map(math.radians,b)
 x=math.sin((lat2-lat1)/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin((lon2-lon1)/2)**2
 return 2*R*math.asin(math.sqrt(min(1,x)))
def calcpath(points):return sum(dist(a,b) for a,b in zip(points,points[1:]))
def segmentdist(p,a,b):
 # Local equirectangular distances in km; no dateline crossing in these courses.
 cos=math.cos(math.radians((a[1]+b[1]+p[1])/3)); dx=(b[0]-a[0])*cos;dy=b[1]-a[1];px=(p[0]-a[0])*cos;py=p[1]-a[1]
 t=max(0,min(1,(px*dx+py*dy)/(dx*dx+dy*dy))) if dx or dy else 0
 return math.hypot(px-dx*t,py-dy*t)*111.195
def simplify(points,tol=.25):
 keep={0,len(points)-1}
 for ax in (0,1):
  for op in (min,max):keep.add(op(range(len(points)),key=lambda i:points[i][ax]))
 stack=list(zip(sorted(keep),sorted(keep)[1:])); maxdiscard=0
 while stack:
  a,b=stack.pop()
  if b<a+2:continue
  d,i=max((segmentdist(points[i],points[a],points[b]),i) for i in range(a+1,b))
  if d>tol: keep.add(i);stack.extend([(a,i),(i,b)])
  else:maxdiscard=max(maxdiscard,d)
 return [[round(p,6) for p in points[i]] for i in sorted(keep)],maxdiscard

def shortest(adj,source,sink):
 d={source:0}; q=[(0,source)]; prev={}
 while q:
  c,a=heapq.heappop(q)
  if c>d[a]:continue
  if a==sink:break
  for b,w,way,direct in adj[a]:
   v=c+w
   if v<d.get(b,float('inf')):d[b]=v;prev[b]=(a,way,direct);heapq.heappush(q,(v,b))
 assert sink in d,'disconnected graph'
 chain=[sink]; edges=[]; at=sink
 while at!=source:
  a,way,direct=prev[at];chain.append(a);edges.append((way,direct));at=a
 return list(reversed(chain)),list(reversed(edges))

def osm(rids,wids,source,sink,rawname,name):
 nd={}; wn={}; eligible={}; sources=[]
 for rid in rids:
  p=Path(f'{rid}.json'); d=json.loads(p.read_bytes()); nd.update({e['id']:(e['lon'],e['lat']) for e in d['elements'] if e['type']=='node'});wn.update({e['id']:e for e in d['elements'] if e['type']=='way'});r=next(e for e in d['elements'] if e['type']=='relation' and e['id']==rid)
  sources.append({'relation':rid,'version':r['version'],'name':r['tags']['name'],'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
  for m in r['members']:
   if m['type']!='way' or m['role'] not in ('main_stream',''):continue
   eligible[m['ref']]=m['role']
 for wid in wids:
  p=Path(f'way-{wid}.json');d=json.loads(p.read_bytes());nd.update({e['id']:(e['lon'],e['lat']) for e in d['elements'] if e['type']=='node'});w=next(e for e in d['elements'] if e['type']=='way'); wn[wid]=w; eligible[wid]='explicit-connector';sources.append({'way':wid,'version':w['version'],'tags':w['tags'],'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
 adj=collections.defaultdict(list)
 for wid,role in eligible.items():
  w=wn[wid];nodes=w['nodes']
  for a,b in zip(nodes,nodes[1:]):
   if a==b:continue
   length=dist(nd[a],nd[b]);adj[a].append((b,length+1e-10,wid,True));adj[b].append((a,length+1e-10,wid,False))
 ids,edges=shortest(adj,source,sink);pts=[nd[i] for i in ids];assert len(ids)==len(set(ids)); simple,maxdiscard=simplify(pts)
 used=list(dict.fromkeys(w for w,_ in edges)); reversed_len=sum(dist(nd[a],nd[b]) for a,b,(_,direct) in zip(ids,ids[1:],edges) if not direct);print(rawname,'ways',len(used),'nodes',len(ids),'simple',len(simple),'length',calcpath(pts),'simplified',calcpath(simple),'max retained segment',max(dist(a,b) for a,b in zip(simple,simple[1:])), 'reverse km',reversed_len,'src',pts[0], 'sink',pts[-1], 'bbox',[min(p[0] for p in pts),min(p[1] for p in pts),max(p[0] for p in pts),max(p[1] for p in pts)],'excluded',sorted(set(eligible)-set(used)))
 assert set(wids).issubset(used)
 return {'rawName':rawname,'name':name,'rank':2,'paths':[simple],'source':'https://www.openstreetmap.org/relation/'+str(rids[-1]),'attribution':'© OpenStreetMap contributors','license':'ODbL 1.0','licenseUrl':'https://www.openstreetmap.org/copyright','sources':sources,'validation':{'endpointNodeIds':[source,sink],'originalVertices':len(ids),'retainedVertices':len(simple),'mappedLengthKm':round(calcpath(pts),2),'simplifiedLengthKm':round(calcpath(simple),2),'maxSimplificationDeviationKm':round(maxdiscard,4),'reversedLengthKm':round(reversed_len,4),'usedWayIds':used,'usedWayCount':len(used),'bbox':[min(p[0] for p in pts),min(p[1] for p in pts),max(p[0] for p in pts),max(p[1] for p in pts)],'joinPolicy':'All edges share original OSM nodes; no fabricated joins; source to mouth path.'}}
def south_america():
 # Permanent Apacheta spring in the Cordillera Chila; not the alternative
 # geographically most remote Mantaro source (seasonal diversion).
 amazon=osm([14383312,251092,1246350,1246349,1246351,2295651],
  [317573066,317573064,317573065,356701908,356701909,356701910,
   1549484145,1549484146,1549484147,1549484148,1549484149,1549484150],
  6499061832,966889091,'Амазонка','Amazonas')
 amazon['definition']='Permanent Apacheta spring–Lloqueta–Hornillos–Apurímac–Ene–Tambo–Ucayali–Amazonas to the Atlantic; the conventional Andes source route (not the alternative Mantaro longest headwater).'
 amazon['validation']['coastlineWayId']=1475337442
 amazon['validation']['coastlineWayVersion']=2
 amazon['validation']['sourceReference']='https://otca.org/wp-content/uploads/2021/01/Strategic-Action-Program-SAP.pdf#page=22'
 amazon['validation']['sourceCoordinateReference']='https://www.uncclearn.org/wp-content/uploads/library/unep08.pdf#page=18'
 amazon['validation']['headwaterDefinitionReference']='https://doi.org/10.1111/area.12069'
 orinoco=osm([1083284],[],10297640079,13758551719,'Река Ориноко','Orinoco')
 orinoco['definition']='Named Río Orinoco main stream to its Atlantic coastline endpoint; no delta tributaries or arbitrary extensions.'
 orinoco['validation']['coastlineWayId']=1503351864
 orinoco['validation']['coastlineWayVersion']=4
 orinoco['validation']['sourceReference']='https://piahs.copernicus.org/articles/377/41/2018/'
 orinoco['validation']['mouthReference']='https://openjicareport.jica.go.jp/pdf/11603503_11.PDF#page=1'
 for r in (amazon,orinoco):
  assert r['validation']['reversedLengthKm']==0
  r['sourceLabel']='OpenStreetMap'
  r['aliases']=['Река Амазонка'] if r['rawName']=='Амазонка' else ['Ориноко']
 return [amazon,orinoco]

def export_routes(output,d):
 output.mkdir(parents=True,exist_ok=True)
 (output/'global-river-routes.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
 (output/'global-river-routes.js').write_text('/* © OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright. Source-to-mouth generalization; geographic coordinates [lon,lat]. */\nwindow.GLOBE_GLOBAL_RIVER_ROUTES='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')

if __name__=='__main__':
 import argparse,os
 parser=argparse.ArgumentParser(description='Build global river routes from saved OpenStreetMap full-relation and full-way JSON snapshots. All output coordinates are lon,lat.')
 parser.add_argument('--source-dir',type=Path,required=True,help='Directory containing N.json for relation IDs and way-N.json for extra way IDs (see GLOBAL_RIVER_ROUTES.md).')
 parser.add_argument('--output',type=Path,required=True,help='Output directory for global-river-routes.js and global-river-routes.json.')
 parser.add_argument('--base-asset',type=Path,help='Preserve previous three validated routes from this JS asset, append/replace only the two South American routes.')
 args=parser.parse_args();output=args.output.resolve();base=args.base_asset.resolve() if args.base_asset else None;os.chdir(args.source_dir)
 if base:
  d=json.loads(base.read_text().split('window.GLOBE_GLOBAL_RIVER_ROUTES=',1)[1].strip().removesuffix(';'))
  d['rivers']=[r for r in d['rivers'] if r['rawName'] not in ('Амазонка','Река Ориноко')]+south_america()
  export_routes(output,d)
  raise SystemExit(0)
 out=[osm([9392347,9392346,9075912,9392345],[1362560156,1362561332],560169256,7054802548,'Янцзы','Yangtze'),osm([2132913,2237396],[1165053045,1165053047,1165056795,1194104470],11084351241,6271332255,'Конго','Congo')]
 out[0]['definition']='Tuotuo–Tongtian–Jinsha–Chang Jiang, main channel and mapped hydraulic connectors at two dams.'
 out[1]['definition']='Hydrologically dominant Lualaba headstream to Boyoma Falls and lower Congo to Atlantic; not the more remote Chambeshi headwater path.'
 d={'crs':'WGS84 [lon,lat]','rivers':out}
 f=osm([2203587],[917821618],2072278497,2275156708,'Муррей','Murray River')
 f['definition']='Named Murray main_stream (Cowombat Flat) through Lake Alexandrina and Coorong to mapped ocean coastline via OSM way 917821618.'
 f['validation']['coastlineWayId']=123453077
 f['validation']['mouthReference']='https://www.legislation.sa.gov.au/_legislation-documents/lz/v/r/2023/fisheries-management-general-miscellaneous-amendment-regulations-2023_21/2023.21.un.pdf#page=27'
 f['validation']['sourceReference']='https://marineregions.org/gazetteer.php/gazetteer.php?id=31370&p=details'
 f['validation']['sourceMouthReference']='https://www.environment.sa.gov.au/topics/water-and-river-murray/basin-river-murray-lakes-and-the-coorong/about-the-river-murray/coorong-lower-lakes-and-murray-mouth'
 f['validation']['independentMouthCoordinateReference']='https://cdn.environment.sa.gov.au/environment/docs/response-water-quality-phytoplankton-north-lagoon-barrage-releases-2010-11-rep.pdf#page=41'
 d['rivers'].append(f)
 for r in d['rivers']:
  r['sourceLabel']='OpenStreetMap'
  r['aliases']=['Река Муррей'] if r['rawName']=='Муррей' else []
 d['source']='© OpenStreetMap contributors';d['license']='ODbL 1.0';d['licenseUrl']='https://www.openstreetmap.org/copyright'
 d['rivers'].extend(south_america())
 export_routes(output,d)
