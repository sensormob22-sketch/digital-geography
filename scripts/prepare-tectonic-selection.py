"""Generate selectable plate outlines from prepare-tectonic-label-points.py output."""
import json
import sys
from pathlib import Path
from shapely import orient_polygons, set_precision
from shapely.geometry import MultiPolygon, Point, mapping, shape

raw, labels, output = map(Path, sys.argv[1:])
label_model = json.loads(labels.read_text())
anchors = {record['id']: record['points'] for record in label_model['labels']}
result = {}
for item in json.loads(raw.read_text()):
    original = shape(item['geo'])
    for tolerance in (.055, .025, 0):
        geometry = orient_polygons(set_precision(
            original.simplify(tolerance, preserve_topology=True), .00001))
        if (geometry.geom_type in ('Polygon', 'MultiPolygon') and geometry.is_valid
                and len(getattr(geometry, 'geoms', [geometry])) == len(original.geoms)
                and original.symmetric_difference(geometry).area / original.area < .015
                and any(geometry.contains(Point(*p)) for p in anchors[item['id']])):
            break
    else:
        raise ValueError(item['id'])
    if geometry.geom_type == 'Polygon':
        geometry = MultiPolygon([geometry])
    result[item['id']] = mapping(geometry)

assert result.keys() == anchors.keys()
output.write_text(json.dumps({'source': label_model['source'], 'plates': result},
                             separators=(',', ':'), ensure_ascii=False) + '\n')
