#!/usr/bin/env python3
"""Cartographic trace of Almeida et al. (1976), fig. 1 on page 46, in WGS84.
Retains the plotted interpretation, not a surveyed or modern continental-shelf boundary."""
import json
from pathlib import Path
import math
from shapely import is_valid, orient_polygons
from shapely.geometry import Polygon, Point, mapping

root=Path(__file__).parent
tr=json.loads((root/'almeida-1976-control.json').read_text())
def lerp(a,b,x):
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
def curve(arr,x):
    return lerp(*(arr[:2] if x<arr[1][0] else arr[1:]), x)
geo=orient_polygons(Polygon([(round(curve(tr['control']['longitudes'],x),2),
                              round(curve(tr['control']['latitudes'],y),2))
    for x,y in tr['pixels']]))
assert geo.is_valid and not geo.is_empty and len(geo.interiors)==0
anchor=[-55,-11]
assert geo.contains(Point(*anchor))
assert all(geo.contains(Point(x,y)) for x,y in [(-60,-3),(-48,-14),(-52,-25),(-59,-32)])
assert all(not geo.contains(Point(x,y)) for x,y in [(-79,-8),(-70,-18),(-72,-28),(-68,-46),(-53,-49),(-35,-24)])
stats={'vertices':len(geo.exterior.coords)-1,'bounds':geo.bounds,'valid':geo.is_valid,'parts':1}
p={'id':'south-american-platform','name':'South American Platform','anchor': anchor,
   'source':{'title':'The Upper Precambrian of South America','authors':'Almeida, Hasui & Brito Neves',
   'year':1976,'figure':'Fig. 1, p. 46','doi':'10.11606/issn.2316-8978.v7i0p45-80',
   'url':'https://revistas.usp.br/bigusp/pt_BR/article/download/45241/48853/53984#page=2',
   'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/',
   'licenseEvidence':'https://revistas.usp.br/wp/sobre-o-portal/',
   'transformation':'Manual exterior trace of published pattern 1 and southern boundary 7, with surrounding internal and cover units included; piecewise linear interpolation of six printed axis ticks. WGS84 approximate classroom figure, not surveyed or seafloor interpretation.'},
   'stats':stats}
(root/'south-american-platform.geojson').write_text(json.dumps({'type':'Feature','properties':p,'geometry':mapping(geo)},ensure_ascii=False,indent=2)+'\n')
print(stats)
