#!/usr/bin/env python3
"""Build a licensed WGS84 Neman centreline from an OSM relation/full XML snapshot."""
import hashlib
import json
import math
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

R, V = '189775', '256'
EXPECTED = '02f611ac7d1e3010e63ea20a25f87615c27276ed140eadaa44f145a981a13f6d'
raw = Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(raw).hexdigest() == EXPECTED
root = ET.fromstring(raw)
rel = root.find(f'./relation[@id="{R}"]')
tags = {t.get('k'): t.get('v') for t in rel.findall('tag')}
assert rel.get('version') == V and tags['waterway'] == 'river' and tags['wikidata'] == 'Q5622'
nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in root.findall('node')}
ways = {w.get('id'): tuple(p.get('ref') for p in w.findall('nd')) for w in root.findall('way')}
selected = [ways[m.get('ref')] for m in rel.findall("member[@role='main_stream'][@type='way']")]
assert len(selected) == 167 and all(len(w) >= 2 for w in selected)
start = rel.find("member[@role='spring'][@type='node']").get('ref')
end = '34492366'
# Last common river/border node: way 968887862 is a member of both Belarus
# admin boundary 59065 and Lithuania 72596; the downstream way 68577715 is not.
border = '243053371'
adj = defaultdict(list)
for i, w in enumerate(selected):
    adj[w[0]].append(i)
    adj[w[-1]].append(i)
assert max(map(len, adj.values())) == 2 and {n for n, edges in adj.items() if len(edges) == 1} == {start, end}
ordered = [start]
remaining = set(range(len(selected)))
while remaining:
    candidates = remaining.intersection(adj[ordered[-1]])
    assert len(candidates) == 1
    i = candidates.pop()
    remaining.remove(i)
    w = selected[i]
    ordered.extend(w[1:] if ordered[-1] == w[0] else w[-2::-1])
assert ordered[-1] == end and len(ordered) == len(set(ordered))
fac = ordered.index(border)
assert int(start) > 0 and fac > 1000
assert ways['968887862'][-1] == border and ways['68577715'][0] == border
pts = [nodes[n] for n in ordered]
# Locally scaled metres for display simplification; preserve exact extrema and endpoints.
tol = 30
sx = 111195 * math.cos(math.radians(54.3))
xy = [(lo*sx, la*111195) for lo,la in pts]
def deviation(p,a,b):
    dx,dy = b[0]-a[0], b[1]-a[1]
    d = dx*dx+dy*dy
    t = min(1,max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d)) if d else 0
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
delims = sorted({0,fac,len(pts)-1,*[f(range(len(pts)),key=lambda i:pts[i][ax]) for ax in (0,1) for f in (min,max)]})
keep = set(delims)
stack = list(zip(delims,delims[1:]))
while stack:
    a,b = stack.pop()
    if b-a < 2: continue
    error,j = max((deviation(xy[j],xy[a],xy[b]),j) for j in range(a+1,b))
    if error > tol:
        keep.add(j)
        stack.extend(((a,j),(j,b)))
keep = sorted(keep)
error = max(deviation(xy[j],xy[a],xy[b]) for a,b in zip(keep,keep[1:]) for j in range(a,b+1))
assert error <= tol
line = [[round(pts[i][0],6),round(pts[i][1],6)] for i in keep]
assert all(a != b for a,b in zip(line,line[1:]))
def distance(a,b):
    dy,dx=math.radians(b[1]-a[1]),math.radians(b[0]-a[0])
    h=math.sin(dy/2)**2+math.cos(math.radians(a[1]))*math.cos(math.radians(b[1]))*math.sin(dx/2)**2
    return 12742.0176*math.asin(math.sqrt(h))
km=lambda seq: sum(distance(a,b) for a,b in zip(seq,seq[1:]))
source_km=km(pts)
shown_km=km(line)
assert 850 < source_km < 1000 and .985 < shown_km / source_km <= 1
# Probes on the upper stream, Stoŭbcy, and Hrodna, plus Kaunas far downstream.
# Use the known upper endpoint, road bridge points in both Belarusian cities, and Kaunas confluence.
for place,pt,radius in (
    ('upper confluence',(27.1089512,53.3479625),.03),
    ('Stoŭbcy',(26.746,53.470),3),
    ('Hrodna',(23.834,53.672),2),
    ('Kaunas confluence',(23.87028,54.90056),.3),
):
    assert min(distance(p,pt) for p in line) < radius, place
result={'source':'© OpenStreetMap contributors','license':'ODbL 1.0','licenseUrl':'https://www.openstreetmap.org/copyright','crs':'WGS84 [lon,lat]',
        'rivers':[{'rawName':'Неман','name':'Neman','rank':2,'paths':[line],'source':f'https://www.openstreetmap.org/relation/{R}',
        'osmRelation':int(R),'osmVersion':int(V),'mainStreamWays':len(selected),
        'focusToIndex':keep.index(fac),'focusSectionKm':round(km(pts[:fac+1]),2),
        'focusEndNode':int(border),'focusBorderWay':968887862,
        'sourceVertices':len(pts),'sourceLengthKm':round(source_km,2),'displayLengthKm':round(shown_km,2),
        'maxSimplificationDeviationM':round(error,2)}]}
Path(sys.argv[2]).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
