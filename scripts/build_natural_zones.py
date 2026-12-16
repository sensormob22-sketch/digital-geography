#!/usr/bin/env python3
"""Build Grade 7 zones from RESOLVE 2017 ecoregions + SCAR ADD 7.13 grounded Antarctica."""
import argparse, collections, hashlib, json
from itertools import groupby
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt
from osgeo import gdal, ogr, osr
gdal.UseExceptions()
ogr.UseExceptions()
W,H=1440,720
TRANSFORM=(-180,.25,0,90,0,-.25)
nodata=65535
LAT=89.875-np.arange(H)[:,None]*.25
LON=np.arange(W)[None,:]*.25-179.875
ARGS=argparse.ArgumentParser(description=__doc__)
ARGS.add_argument('--sources',type=Path,required=True,help='directory containing the local source files')
ARGS.add_argument('--output',type=Path,help='write output JSON; omit for dry-run')
args=ARGS.parse_args()
def path(name):
    return str(args.sources/name)
def srs(epsg):
    ref=osr.SpatialReference()
    ref.ImportFromEPSG(epsg)
    ref.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return ref
# Re-rasterize original publisher polygons at geographic cell centres.
source=ogr.Open(path('resolve2017/Ecoregions2017.shp'))
layer=source.GetLayer()
ecoregion={int(f['ECO_ID']):(int(f['BIOME_NUM']),f['ECO_NAME'],f['LICENSE']) for f in layer}
assert len(ecoregion)==847 and all(meta[2]=='CC-BY 4.0' for meta in ecoregion.values())
assert layer.GetSpatialRef().IsGeographic()
ecogrid=gdal.GetDriverByName('MEM').Create('',W,H,1,gdal.GDT_UInt16)
ecogrid.SetGeoTransform(TRANSFORM)
ecogrid.SetProjection(srs(4326).ExportToWkt())
b=ecogrid.GetRasterBand(1)
b.Fill(nodata)
b.SetNoDataValue(nodata)
layer.ResetReading()
assert gdal.RasterizeLayer(ecogrid,[1],layer,options=['ATTRIBUTE=ECO_ID'])==0
eco=b.ReadAsArray()
assert set(np.unique(eco))<=set(ecoregion)|{nodata}
if (args.sources/'resolve-id-025.tif').exists():
    assert np.array_equal(eco,gdal.Open(path('resolve-id-025.tif')).ReadAsArray())
# Assign whole ecoregions; selections do not trace or compare the school map.
# RESOLVE courses are ecological analogues, not one-to-one textbook biomes.
weights=np.broadcast_to(np.cos(np.deg2rad(LAT)),eco.shape)
area=np.bincount(eco.ravel(),weights=weights.ravel(),minlength=65536)
equator=np.bincount(eco.ravel(),weights=(weights*(np.abs(LAT)<12)).ravel(),minlength=65536)
lookup=np.zeros(65536,np.uint8)
for eid,(biome,name,_) in ecoregion.items():
    label=name.casefold()
    if biome==1 and area[eid] and equator[eid]>=area[eid]/2:
        lookup[eid]=1 # near-equatorial tropical moist broadleaf forests
    elif biome==7 or eid in {71,72,74,75,76,583,584,585}:
        lookup[eid]=2 # tropical savannas/open woodlands and named flooded analogues
    elif biome==13:
        lookup[eid]=3 # deserts and xeric shrublands; includes semi-desert margins
    elif biome==12:
        lookup[eid]=4 # Mediterranean-type forests, woodlands and scrub
    elif biome==8:
        lookup[eid]=5 # temperate grassland/steppe analogues, including prairies and pampas
    elif biome==4:
        # RESOLVE biome 4 combines broadleaf and mixed forests. Keep the
        # explicitly mixed/hemiboreal and selected boreal-transition units
        # together; the Appalachian 'mixed mesophytic' unit is an exception:
        # mixed deciduous hardwoods, not the broadleaf-conifer school zone.
        if ('mixed' in label or eid in {333,335,342,344,687}) and eid!=329:
            lookup[eid]=7
        elif not any(term in label for term in ('steppe','forest-savanna','submediterranean')):
            lookup[eid]=6
    elif biome==6:
        lookup[eid]=8
    elif biome==11 and eid not in {0,118,119,120,121,122,123,124,125,127,128,129,130,131,132,133,134,196,404,405,410,411,416,419,420,421,771,780,782}:
        lookup[eid]=10 if 'arctic desert' in label else 9
grid=lookup[eco]
grid[(eco==0)&(LAT>=60)]=10 # RESOLVE Rock and Ice; no ice sheet extent inflation
grid[LAT[:,0]<0]=np.where(grid[LAT[:,0]<0]==9,0,grid[LAT[:,0]<0])
# Grounded land only in Antarctica. Use the SCAR projected ground-land mask,
# sampled by transforming the 0.25 degree geographic cell centres to EPSG:3031.
poles=ogr.Open(path('scar-add-713.gpkg'))
grounded=poles.GetLayerByName('add_coastline_med_res_polygon_v7_13')
assert grounded.GetSpatialRef().GetAuthorityCode(None)=='3031'
assert grounded.SetAttributeFilter("surface = 'land'")==0
d=gdal.GetDriverByName('MEM').Create('',6400,6400,1,gdal.GDT_Byte)
t=(-3200000,1000,0,3200000,0,-1000)
d.SetGeoTransform(t)
d.SetProjection(srs(3031).ExportToWkt())
assert gdal.RasterizeLayer(d,[1],grounded,burn_values=[1])==0
if (args.sources/'scar-land-polar-1km.tif').exists():
    assert np.array_equal(d.ReadAsArray(),gdal.Open(path('scar-land-polar-1km.tif')).ReadAsArray())
anti=np.broadcast_to(LAT<-60,grid.shape)
x,y=np.broadcast_arrays(LON,LAT)
p=np.asarray(osr.CoordinateTransformation(srs(4326),srs(3031)).TransformPoints(np.c_[x[anti],y[anti]]))
col=np.floor((p[:,0]-t[0])/1000).astype(int)
row=np.floor((t[3]-p[:,1])/1000).astype(int)
valid=(row>=0)&(row<d.RasterYSize)&(col>=0)&(col<d.RasterXSize)
land=d.ReadAsArray()
assert set(np.unique(land))=={0,1}
ground=np.zeros(len(row),dtype=bool)
ground[valid]=land[row[valid],col[valid]]==1
grid[anti]=np.where(ground,11,0)
assert set(np.unique(grid))==set(range(12))
def zone(lat,lon):
    return grid[min(H-1,int((90-lat)*4)),int(((lon+180)%360)*4)]
checks={
    0:[(0,-145),(-81,174),(35,-25),(-35,80)], # Ross ice shelf and open ocean
    1:[(-3.1,-62.2),(-.8,22),(.6,114.3)],
    2:[(6.9,-68),(-2.3,34.8),(-15.5,-47.7)],
    3:[(24.5,20),(42,106.4),(-23.1,-70.05)],
    4:[(37,-5.45),(-34.2,19),(-33.8,116)],
    5:[(46.1,34.2),(51.3,69),(-34.6,-62.4)],
    6:[(50.3,9.3),(39.8,-82)],
    7:[(53.6,27.7),(54.4,24.3)],
    8:[(60.1,103),(63.1,126.3),(55.2,-100)],
    9:[(72.5,94),(71.4,70.2),(70.1,-154)],
    10:[(78,-42),(80.8,57.5)],
    11:[(-81,76),(-90,0)]
}
for code,points in checks.items():
    for lat,lon in points:
        assert zone(lat,lon)==code,(code,lat,lon,int(zone(lat,lon)))
anchors={}
for i in range(1,12):
    mask=grid==i
    wrap=np.concatenate((mask[:,-96:],mask,mask[:,:96]),axis=1)
    room=distance_transform_edt(np.pad(wrap,((1,1),(0,0))))[1:-1,96:96+W]
    sy,sx=checks[i][0]
    nearby=(LAT-sy)**2+(((LON-sx+180)%360-180)*np.cos(np.deg2rad(sy)))**2
    for clearance in [6,4,2,1]:
        idx=mask&(room>=clearance)
        if idx.any():
            r,c=np.unravel_index(np.argmin(np.where(idx,nearby,np.inf)),grid.shape)
            anchors[str(i)]=[float(LAT[r,0]),float(LON[0,c])]
            assert zone(*anchors[str(i)])==i
            break
    assert str(i) in anchors
rows=[[v for k,g in groupby(row.tolist()) for v in (k,len(list(g)))] for row in grid]
raw=b''.join(bytes([code])*n for row in rows for code,n in zip(row[::2],row[1::2]))
assert raw==grid.tobytes()
sha=hashlib.sha256(raw).hexdigest()
payload=dict(version=1,width=W,height=H,gridSha256=sha,anchors=anchors,rows=rows)
if args.output:
    args.output.write_text(json.dumps(payload,separators=(',',':'))+'\n',encoding='utf-8')
nonpolar=~anti
mapped=float(np.sum(weights[(eco!=nodata)&nonpolar&(grid>0)])/np.sum(weights[(eco!=nodata)&nonpolar]))
print('Points passed:',sum(map(len,checks.values())), 'cell counts:',sorted(collections.Counter(grid.ravel()).items()))
print('Non-Antarctic RESOLVE land sampled area mapped:',round(mapped*100,2),'%')
print('Digest:',sha,'anchors:',anchors,'JSON bytes:',len(json.dumps(payload,separators=(',',':')))+1)

