"""Georeference open licensed SVG districts using the geoBoundaries national edge.

Usage: python scripts/prepare-belarus-highland-outlines.py SVG ADM0_GEOJSON
Requires NumPy, SciPy and Shapely 2.x; see docs/BELARUS_HIGHLAND_OUTLINES.md.
"""
import hashlib, re, json, sys, xml.etree.ElementTree as ET
import numpy as np
from shapely import union_all
from shapely.geometry import Polygon, Point, shape
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
from pathlib import Path
svg,border=map(Path,sys.argv[1:3])
assert hashlib.sha256(svg.read_bytes()).hexdigest()=="16b93f2b86e350733e95e8caa80790b9aa7275236fa89b691f42a550d8b21b13"
assert hashlib.sha256(border.read_bytes()).hexdigest()=="d8cf72e9e8f79a8c80f0b20c480f033abaded6bdc1b758d602fa635e5765ea45"
src=ET.parse(svg)
rajon=next(g for g in src.iter() if g.get('id')=='rajon')
def paths(d):
    pos=np.zeros(2,dtype=float); rings=[]
    for part in re.findall(r'm\s*([^mz]+)z',d):
        arr=np.array([float(i) for i in re.findall(r'[+-]?(?:\d*\.\d+|\d+)(?:[eE][+-]?\d+)?',part)]).reshape(-1,2)
        pts=np.cumsum(arr,axis=0)+pos
        pos=pts[0]
        rings.append(Polygon(pts).buffer(0))
    return union_all(rings)
regions={p.get('id'):paths(p.get('d')) for p in rajon if p.get('d')}
country=union_all(list(regions.values()),grid_size=.004).buffer(.04)
if country.geom_type=='MultiPolygon':country=max(country.geoms,key=lambda x:x.area)
assert country.geom_type=='Polygon'
raw=shape(json.loads(border.read_text())['features'][0]['geometry'])
if raw.geom_type=='MultiPolygon':raw=max(raw.geoms,key=lambda v:v.area)
COS=np.cos(np.deg2rad(54));ref=np.array([28.,54.])
from shapely.ops import transform, polylabel
geo=transform(lambda x,y: ((np.asarray(x)-ref[0])*111.195*COS,(np.asarray(y)-ref[1])*111.195),raw)
def sample(line,length=1):
 return np.array([line.interpolate(i).coords[0] for i in np.arange(0,line.length,length)])
S=(sample(country.exterior,1.9)-[480,413])/400
T=sample(geo.exterior,1.15)
treeT=cKDTree(T)
def f2(x,a,quad):
    X,Y=x.T;u=np.stack([X,Y,np.ones_like(X),X*X,X*Y,Y*Y] if quad else [X,Y,np.ones_like(X)],axis=-1)
    return u@a.reshape(-1,2)
A=np.array([[ (T[:,0].max()-T[:,0].min())/(S[:,0].max()-S[:,0].min()),0.],[0,-(T[:,1].max()-T[:,1].min())/(S[:,1].max()-S[:,1].min())],[0.,0.]])
A[2]=np.median(T,axis=0)-np.median(f2(S,A,False),axis=0)
# Use the full border's distribution rather than forcing alignment of a few extrema.
for quad in [False,True]:
    if quad:A=np.r_[A,np.zeros((3,2))]
    S_fit=S[np.arange(len(S))%6!=0]
    def residual(a):
        u=f2(S_fit,a,quad)
        tai=treeT.query(u)[1]
        sai=cKDTree(u).query(T[::3])[1]
        return np.r_[(u-T[tai]).ravel(),(u[sai]-T[::3]).ravel()]
    for smooth in [12.,5.,2.]:
        A=least_squares(residual,A.ravel(),loss='soft_l1',f_scale=smooth,max_nfev=100).x.reshape(-1,2)
    D=treeT.query(f2(S,A,quad))[0]
    Drev=cKDTree(f2(S,A,quad)).query(T)[0]
assert np.percentile(D[::6],95)<3.1 and np.median(D[::6])<1.10
print('Border holdout median and p95 (km):',np.percentile(D[::6],[50,95]),file=sys.stderr)
def transform_wgs(x,y):
 xy=(np.column_stack([x,y])-[480,413])/400
 ll=f2(xy,A,True)/[111.195*COS,111.195]+ref
 return ll.T
# Map district numbers verified against positions of SVG labels and its legend.
# Use the known seed point unless it falls outside the detailed geometry.
selected={
 'Витебская возвышенность':('path49',3,(30.537072,55.164728),(728,181)),
 'Новогрудская возвышенность':('path27',25,(25.87,53.6),(281,451)),
 'Минская возвышенность':('path25',15,(27.1,54.05),(465,355)),
 'Ошмянская возвышенность':('path99',14,(26.1,54.45),(329,338))
}
link='https://commons.wikimedia.org/wiki/File:Physiographic_regions_of_Belarus.svg'
lic='https://creativecommons.org/licenses/by-sa/3.0/'
result={}
for name,(pid,num,anchor,label) in selected.items():
    xy=np.array(label)*778.33701/973
    assert regions[pid].contains(Point(*xy))
    state=transform(transform_wgs,regions[pid])
    g=state.simplify(.003,preserve_topology=True)
    assert g.geom_type=='Polygon' and g.is_valid and not g.is_empty
    assert g.symmetric_difference(state).area/state.area<.008
    assert g.difference(raw).area/g.area<.025
    p=Point(anchor)
    if not g.contains(p): p=polylabel(g,tolerance=.003)
    rings=[[[round(lat,5),round(lon,5)] for lon,lat in ring.coords][:-1] for ring in [g.exterior,*g.interiors]]
    rebuilt=Polygon(*[[(lon,lat) for lat,lon in rings[0]], [[(lon,lat) for lat,lon in h] for h in rings[1:]]])
    assert rebuilt.is_valid and len(rings[0])>35
    assert rebuilt.contains(Point(round(p.x,5),round(p.y,5)))
    result[name]=dict(name=name,kind='natural',quality='physiographic-2001',mapDistrict=num,source=link,
                      license=lic,author='Askirka',rings=rings,anchor=[round(p.y,5),round(p.x,5)])
    print(num,name,len(rings[0]),np.round(g.bounds,4).tolist(),file=sys.stderr)
print('/* Derived relief regions: Askirka, CC BY-SA 3.0. See docs/BELARUS_HIGHLAND_OUTLINES.md. */')
print('window.GLOBE_GRADE9_HIGHLANDS='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';')
