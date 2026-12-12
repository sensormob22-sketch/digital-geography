"""Convert the user-selected features from the embedded Atlas §5 Web Map.

Usage: python scripts/prepare-belarus-tectonics.py webmap-data.json output.geojson
Web map: https://www.arcgis.com/home/item.html?id=91a4c886df2b4f5b9b692a1c03e3da44
No basemaps or map imagery are read or copied. Coordinates are WGS84 GeoJSON.
"""
import json, math, sys
from pathlib import Path
data=json.loads(Path(sys.argv[1]).read_text())
k=6378137
entries = {
 (2,3): ('Украинский щит','positive'), (2,1): ('Белорусская антеклиза','positive'), (2,2): ('Воронежская антеклиза','positive'),
 (0,1): ('Оршанская впадина','negative'), (0,2): ('Подлясско-Брестская впадина','negative'), (0,4): ('Припятский прогиб','negative'),
 (1,2): ('Жлобинская седловина','transition'), (1,4): ('Полесская седловина','transition'),
 (1,5): ('Микашевичско-Житковичский выступ','positive')
}
def degrees(p):
 x,y=p
 return [round(math.degrees(x/k),6),round(math.degrees(math.atan(math.sinh(y/k))),6)]
features=[]
layer_keys={'1989ae57341-layer-146':0,'1989acd5ce9-layer-97':1,'1989aa28e67-layer-20':2}
for layer in data['operationalLayers']:
 idx=layer_keys.get(layer['id'])
 if idx is None: continue
 for f in layer['featureCollection']['layers'][0]['featureSet']['features']:
  rec=entries.get((idx,f['attributes']['OBJECTID']))
  if not rec: continue
  assert f['geometry']['spatialReference']['latestWkid']==3857
  assert f['popupInfo']['title'].strip()==rec[0], f['popupInfo']['title']
  rings=[[degrees(p) for p in r] for r in f['geometry']['rings']]
  assert len(rings)==1
  for r in rings:
   assert r[0]==r[-1]
   if sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(r,r[1:]))<0:r.reverse()
  features.append({'type':'Feature','properties':{'name':rec[0],'classification':rec[1],
   'level':'crystalline basement','source':'https://www.arcgis.com/home/item.html?id=91a4c886df2b4f5b9b692a1c03e3da44',
   'year':2025,'scale':'Not specified in the atlas web map metadata','license':'Not assessed at the project owner’s direction',
   'sourceLayer':layer['id'],'sourceObjectId':f['attributes']['OBJECTID'],
   'dateRetrieved':'2026-12-12' if (idx,f['attributes']['OBJECTID'])==(0,2) else '2026-12-11','scope':'Belarus teaching map, not a survey-grade boundary'},'geometry':{'type':'Polygon','coordinates':rings}})
assert len(features)==len(entries) and len({f['properties']['name'] for f in features})==len(entries)
Path(sys.argv[2]).write_text(json.dumps({'type':'FeatureCollection','features':features},ensure_ascii=False,separators=(',',':'))+'\n')
