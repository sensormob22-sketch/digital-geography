"""Generate coastline-masked geographical rasters from school current axes.

python scripts/prepare-ocean-current-rasters.py ne_50m_land.geojson > public/globus/ocean-current-data.js
Run from the repository root; requires NumPy, Shapely 2.x and SciPy.
"""
import hashlib
import json
import sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from shapely import contains_xy, union_all
from shapely.geometry import shape

LAND_SHA = 'e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b'
landfile = Path(sys.argv[1])
raw = landfile.read_bytes()
assert hashlib.sha256(raw).hexdigest() == LAND_SHA
land = union_all([shape(f['geometry']) for f in json.loads(raw)['features']])
source = json.loads(Path('scripts/data/ocean-current-routes.json').read_text())
assert len(source) == 13 and len({r['id'] for r in source}) == len(source)
W, H, R = 1440, 720, 6371.0088
D = np.pi/180
xs = (np.arange(W) + 0.5)/4 - 180
ys = 90 - (np.arange(H) + 0.5)/4
GX, GY = np.meshgrid(xs, ys)
ocean = ~contains_xy(land, GX, GY)

def sphere(x, y):
    x, y = np.asarray(x)*D, np.asarray(y)*D
    c = np.cos(y)
    return np.stack((c*np.cos(x), c*np.sin(x), np.sin(y)), axis=-1)

result = {}
for r in source:
    r = dict(r)
    coords = np.array(r.pop('track'), dtype=float)
    x = np.unwrap(coords[:,0]*D)/D
    y = coords[:,1]
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(sphere(x,y),axis=0),axis=1))]
    times = np.linspace(0, d[-1], int(np.ceil(d[-1]*R/24))+1)
    paths = np.stack((PchipInterpolator(d,x)(times), PchipInterpolator(d,y)(times)),axis=1)
    paths[:,0] = (paths[:,0]+180)%360-180
    wet = ~contains_xy(land, paths[:,0],paths[:,1])
    print(r['id'], 'samples',len(paths),'wet',round(float(wet.mean()),4), file=sys.stderr)
    assert wet.mean() > .955
    rows = []
    reach = r.pop('width')
    yi = np.flatnonzero((ys>=paths[:,1].min()-reach/105)&(ys<=paths[:,1].max()+reach/105))
    dists = cKDTree(sphere(paths[wet,0],paths[wet,1])).query(sphere(GX[yi], GY[yi]))[0]
    distance = 2*R*np.arcsin(dists/2)
    raster = np.select([distance<=reach*.74,distance<=reach*.91,distance<=reach],[143,101,55],0) * ocean[yi]
    assert (raster>0).sum()>=150
    for j, a in zip(yi, raster):
        bounds = np.r_[0,np.flatnonzero(np.diff(a))+1,W]
        row = [int(j)]
        for lo,hi in zip(bounds[:-1], bounds[1:]):
            if a[lo]:
                row.extend([int(lo),int(hi-lo),int(a[lo])])
        if len(row)>1: rows.append(row)
    channels=[]
    for group in np.split(np.arange(len(paths)),np.flatnonzero(np.diff(wet))+1):
        if wet[group[0]] and len(group)>1:
            channels.append(np.round(paths[group],4).tolist())
    assert channels
    r.update(raster=rows,paths=channels)
    result[r['ru']]=r
print('/* Schematic current rasters and directed vectors; see docs/OCEAN_CURRENT_LAYERS.md. */')
print('window.GLOBE_OCEAN_CURRENT_DATA='+json.dumps(dict(w=W,h=H,records=result),ensure_ascii=False,separators=(',',':'))+';')
