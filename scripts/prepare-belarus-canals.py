#!/usr/bin/env python3
"""Build standalone WGS84 canal centrelines from OpenStreetMap waterway relations."""
import json, math, sys, urllib.request
from collections import defaultdict
from pathlib import Path

ROWS=(
 ("Днепровско-Бугский канал",9191876,18,9,274482951,
  "https://eec.eaeunion.org/upload/medialibrary/03e/Monitoring-vodnogo-transporta-18.05.pdf#page=2"),
 ("Августовский канал",3404065,39,81,1893322741,
  "https://www.gov.pl/web/wody-polskie-bialystok/szlaki-zeglowne"),
)
def build(name,rid,version,expected,start,scope):
    local=Path(str(rid)+".json")
    if local.is_file():
        payload=json.loads(local.read_text())
    else:
        request=urllib.request.Request(
          f"https://api.openstreetmap.org/api/0.6/relation/{rid}/full.json",
          headers={"User-Agent":"Digital-Geography/1.0 canal geometry generator"})
        with urllib.request.urlopen(request,timeout=30) as response:
            payload=json.load(response)
    objects={(e["type"],e["id"]):e for e in payload["elements"]}
    relation=objects["relation",rid]
    assert relation["version"]==version and relation["tags"].get("waterway")=="canal"
    ways=[objects["way",m["ref"]]["nodes"] for m in relation["members"]
        if m["type"]=="way" and m["role"] in ("","main_stream")]
    assert len(ways)==expected
    adj=defaultdict(list)
    for j,w in enumerate(ways):
        for n in (w[0],w[-1]): adj[n].append(j)
    ends=[n for n,joins in adj.items() if len(joins)==1]
    assert len(ends)==2 and start in ends and max(map(len,adj.values()))==2
    ns=[start]; remaining=set(range(len(ways)))
    while remaining:
        nexts=[j for j in adj[ns[-1]] if j in remaining]
        assert len(nexts)==1, "Disconnected/branching source relation"
        j=nexts[0]; remaining.remove(j)
        w=ways[j]
        ns.extend(w[1:] if ns[-1]==w[0] else w[-2::-1])
    assert ns[-1] in ends and ns[0]!=ns[-1]
    pts=[(objects["node",n]["lon"],objects["node",n]["lat"]) for n in ns]
    def distance(a,b):
        dphi=math.radians(b[1]-a[1]);dl=math.radians(b[0]-a[0])
        x=math.sin(dphi/2)**2+math.cos(math.radians(a[1]))*math.cos(math.radians(b[1]))*math.sin(dl/2)**2
        return 2*6371.0088*math.asin(math.sqrt(x))
    km=lambda points:sum(distance(a,b) for a,b in zip(points,points[1:]))
    metresX=111195*math.cos(math.radians(sum(p[1] for p in pts)/len(pts)))
    xy=[(p[0]*metresX,p[1]*111195) for p in pts]
    def segment_distance(p,a,b):
        dx=b[0]-a[0];dy=b[1]-a[1];m=dx*dx+dy*dy
        t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/m)) if m else 0
        return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
    extrema=sorted({0,len(pts)-1,*[f(range(len(pts)),key=lambda i:pts[i][axis])
        for axis in (0,1) for f in (min,max)]})
    keep=set(extrema); stack=list(zip(extrema,extrema[1:]))
    while stack:
        a,b=stack.pop()
        if b<=a+1:continue
        dev,j=max((segment_distance(xy[j],xy[a],xy[b]),j) for j in range(a+1,b))
        if dev>18:
            keep.add(j);stack.extend(((a,j),(j,b)))
    keep=sorted(keep); line=[[round(x,6),round(y,6)] for i,(x,y) in enumerate(pts) if i in keep]
    error=max((segment_distance(xy[j],xy[a],xy[b]) for a,b in zip(keep,keep[1:]) for j in range(a,b+1)),default=0)
    assert error<=18 and all(a!=b for a,b in zip(line,line[1:]))
    bounds=[min(p[0] for p in line),min(p[1] for p in line),max(p[0] for p in line),max(p[1] for p in line)]
    assert .975<=km(line)/km(pts)<=1.0001
    return {"name":name,"paths":[line],"source":f"https://www.openstreetmap.org/relation/{rid}",
         "scopeSource":scope,"osmRelation":rid,"osmVersion":version,"bounds":bounds,
         "sourceVertices":len(pts),"sourceLengthKm":round(km(pts),2),"displayLengthKm":round(km(line),2),
         "maxSimplificationDeviationM":round(error,2)}

result={"source":"© OpenStreetMap contributors","license":"ODbL 1.0",
    "licenseUrl":"https://www.openstreetmap.org/copyright","crs":"WGS84 [lon,lat]",
    "canals":[build(*r) for r in ROWS]}
text=json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n"
if len(sys.argv)>1: Path(sys.argv[1]).write_text(text,encoding="utf-8")
else: sys.stdout.write(text)
