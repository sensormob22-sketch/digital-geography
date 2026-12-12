"""Preserve registered contours separately from catalogue markers.
Usage: python scripts/prepare-belarus-deposit-areas.py potash.json dolomite.json OUTPUT
Inputs: Belgosgeocentr public viewer getMainObjects response for IDs 18646 and 18659.
Requires Shapely 2.x. Reserve figures in the source block names are not copied.
"""
import json
import sys
from pathlib import Path
from shapely import MultiPolygon, Polygon, make_valid, orient_polygons
from shapely.geometry import mapping
from shapely.validation import explain_validity

layers = {
    'field_1506': ('Петриковское', 'catalogueContour', 1),
    'field_310': ('Руба', 'reserveBlocks', 42),
}
records = {}
for path in sys.argv[1:3]:
    for row in json.loads(Path(path).read_text())['objectFields']:
        identifier = row['id']
        if identifier not in layers:
            continue
        name, kind, expected = layers[identifier]
        assert len(row['contours']) == expected
        parts = []
        for obj in row['contours']:
            ring = [(float(lon), float(lat)) for lat, lon in obj['coordinates']]
            assert all(23 < x < 33 and 51 < y < 57 for x, y in ring)
            geom = Polygon(ring)
            if not geom.is_valid:
                # The single Petrikov ring revisits a vertex. Split at that
                # same vertex, without buffering or extrapolating boundaries.
                assert identifier == 'field_1506' and explain_validity(geom).startswith('Ring Self-intersection')
                fixed = make_valid(geom)
                assert fixed.geom_type in ('MultiPolygon', 'GeometryCollection')
                new = [p for p in fixed.geoms if p.geom_type == 'Polygon']
                assert abs(sum(p.area for p in new) - geom.area) < 1e-10
                for p in new:
                    assert set(p.exterior.coords) <= set(geom.exterior.coords)
                geom = MultiPolygon(new) if len(new)>1 else new[0]
            assert geom.is_valid and not geom.is_empty
            parts.append(mapping(orient_polygons(geom)))
        records[name] = {'id':identifier, 'kind':kind, 'parts':parts}
assert len(records) == len(layers)
data = {'source': 'https://mineral-map.belgeocentr.by/', 'dateRetrieved':'2026-12-11', 'records':records}
Path(sys.argv[3]).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
