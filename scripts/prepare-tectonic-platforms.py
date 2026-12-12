"""Extract and label two published tectonic-platform outlines from Hasterok 2022.

Usage: python scripts/prepare-tectonic-platforms.py global_gprv.shp tectonic-platforms.json
Dependencies: Shapely >= 2.1, pyshp. The input SHP is not stored in the repository.
"""
import hashlib
import json
import sys
from pathlib import Path

import shapefile
from shapely import MultiPolygon, Point, orient_polygons, set_precision
from shapely.geometry import shape
from shapely.ops import polylabel

source, output = map(Path, sys.argv[1:])
sha = hashlib.sha256(source.read_bytes()).hexdigest()
assert sha == '5e38da12c06b049c7f6b0e71627c1684be856e8847ce098dc963387b055d2f86'

# Use an explicit geological crosswalk: a match on the text "Platform"
# alone would also collect unrelated passive margins and petroleum units.
spec = {
    171: ('scythian', 'Scythian Platform', 'accretionary complex',
          'Скифская платформа', 'Скіфская платформа'),
    505: ('moesian', 'Moesian Platform', 'shield',
          'Мёзийская платформа', 'Мёзійская платформа'),
}
# Real interior geological units used only to derive annotation anchors.
# Their geometry neither depicts nor implies the enclosing school platform's boundary.
reference_spec = {
    49: ('Аравийская платформа', 'Ar Rayn Terrane'),
    552: ('Индостанская платформа', 'Eastern Dharwar Craton'),
    499: ('Восточно-Европейская платформа', 'Voronezh Massif'),
    360: ('Западно-Сибирская плита', 'Uvat Massif'),
    383: ('Австралийская платформа', 'Capricorn Orogen'),
    780: ('Южно-Американская платформа', 'Ventuari-Tapajos Belt'),
    617: ('Северо-Американская платформа', 'English River-Opinaca Metasedimentary Belt'),
    877: ('Антарктическая платформа', 'Mawson Craton'),
}
references = {}
records = []
for item in shapefile.Reader(str(source)).iterShapeRecords():
    source_id = item.record['id']
    if source_id in reference_spec:
        label, name = reference_spec[source_id]
        assert item.record['prov_name'] == name and label not in references
        geom = shape(item.shape.__geo_interface__)
        assert geom.is_valid and not geom.is_empty
        parts = list(geom.geoms) if geom.geom_type == 'MultiPolygon' else [geom]
        anchors = []
        for polygon in sorted(parts, key=lambda p: p.area, reverse=True):
            point = polylabel(polygon, tolerance=.01)
            anchor = [round(point.x, 4), round(point.y, 4)]
            assert polygon.contains(Point(*anchor))
            anchors.append(anchor)
        references[label] = {'sourceId': source_id, 'sourceUnit': name, 'points': anchors}
    if source_id not in spec:
        continue
    key, name, category, ru, be = spec[source_id]
    assert (item.record['prov_name'], item.record['prov_type']) == (name, category)
    original = shape(item.shape.__geo_interface__)
    if original.geom_type == 'Polygon':
        original = MultiPolygon([original])
    assert original.geom_type == 'MultiPolygon' and original.is_valid and not original.is_empty
    mapped = orient_polygons(set_precision(original, 0.0001))
    if mapped.geom_type == 'Polygon':
        mapped = MultiPolygon([mapped])
    assert mapped.is_valid
    assert len(mapped.geoms) == len(original.geoms)
    assert sum(len(p.interiors) for p in mapped.geoms) == sum(len(p.interiors) for p in original.geoms)
    assert original.symmetric_difference(mapped).area / original.area < .001
    def pairs(ring):
        return [[round(x, 4), round(y, 4)] for x, y in ring.coords]
    polygons = sorted(mapped.geoms, key=lambda p: p.area, reverse=True)
    anchors = []
    for polygon in polygons:
        pt = polylabel(polygon, tolerance=.01)
        anchor = [round(pt.x, 4), round(pt.y, 4)]
        assert polygon.contains(Point(*anchor)) and original.contains(Point(*anchor))
        anchors.append(anchor)
    records.append({
        'id': key, 'labels': {'ru': ru, 'be': be, 'en': name},
        'sourceId': source_id, 'sourceType': category, 'points': anchors,
        'geometry': {'type': 'MultiPolygon', 'coordinates': [
            [pairs(r) for r in [p.exterior, *p.interiors]] for p in polygons
        ]}
    })
assert {r['sourceId'] for r in records} == set(spec) and len(records) == len(spec)
assert len(references) == len(reference_spec)
payload = {
    'source': {
        'authors': 'Hasterok, Halpin, Collins, Hand, Kreemer, Gard, Glorie',
        'title': 'New Maps of Global Geological Provinces and Tectonic Plates',
        'doi': '10.1016/j.earscirev.2022.104069',
        'datasetDoi': '10.5281/zenodo.6586972',
        'dataset': 'https://zenodo.org/records/6586972',
        'license': 'CC BY 4.0',
        'dateRetrieved': '2026-12-11',
        'transformation': 'Selected exact global_gprv records, normalized WGS84 GeoJSON winding and rounded coordinates at 0.0001 degrees without simplification; verified interior label points.'
    },
    'platforms': sorted(records, key=lambda r: r['sourceId']),
    'referenceAnchors': dict(sorted(references.items())),
}
output.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n')
