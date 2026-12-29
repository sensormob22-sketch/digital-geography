# Индо-Гангская низменность (7 класс)

**Source:** Named Landforms of the World v2 (NLWv2), Esri with USGS collaborators,
Bridges Divisions layer `1`, `OBJECTID=35`, **Plains of the Indo-Gangetic Lowland**.
[Frye et al., 2023](https://doi.org/10.1080/24694452.2023.2200548) describes the
compilation; [USGS publication record](https://pubs.usgs.gov/publication/70251083).
This is the named physiographic division, not a river catchment, cropland extent,
country boundary or an inferred elevation-threshold ellipse. The selected division
includes the Punjab Plains, the Ganges valley and delta, the middle Indus valley and
Indus delta, with a specific regional-definition scope according to NLWv2.

- [Item metadata / licence](https://www.arcgis.com/home/item.html?id=f975b762b9ca447cb4b7dd1438133d09).
  The [machine-readable item record](https://www.arcgis.com/sharing/rest/content/items/f975b762b9ca447cb4b7dd1438133d09?f=pjson)
  identifies Esri and explicitly licenses the data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  A compact, conditional attribution outside the globe links to the source item.
  The displayed outline has been adapted (topology repair and cartographic simplification).
- [Exact source feature](https://services1.arcgis.com/pf6KDbd8NVL1IUHa/arcgis/rest/services/Named_Landforms_of_the_World_v2/FeatureServer/1/query?where=OBJECTID%3D35&outFields=%2A&outSR=4326&f=geojson),
  fetched 2026-12-29, SHA-256 `2d0407ddf4d4ec87806bd616b8cbd2a7b63d5326249d6aec076aa82447a5ebb0`.
  Raw 1,368,308 bytes, one feature, 42,087 coordinate pairs including closure,
  longitude 66.80895–96.27575°E, latitude 20.63392–32.95633°N.
- Reproduction: `python scripts/extend-indo-gangetic-outline.py [optional_raw.geojson]`
  with Shapely 2.2, pyproj 3.8. The source ring self-intersects in the delta at
  90.54152991°E, 22.207604422°N; project WGS84 to a local Lambert azimuthal
  equal-area projection (27°N, 80°E), repair with GEOS `make_valid` and dissolve
  polygonal overlaps. Raw projected (invalid) area 933,614.60 km²; repaired
  933,088.93 km² (difference ~0.0563%). No manual vertices, hull or bridges added.
  Topology-preserving simplification at 1,500 m, convert back to WGS84 and round
  to four decimal places: valid MultiPolygon with all eight components and all
  fourteen holes of the repaired feature, 2,507 stored non-closing vertices,
  symmetric difference 0.7576% of the repaired source area. The renderer closes
  rings and fills even-odd to preserve holes. Cartographic reference extent,
  not a legally surveyed boundary or a new numerical claim in the object card.
- Source and baked geometry contain the original Grade 7 anchor (26.022°N,
  84.341°E), Lahore, Delhi, Patna, Dhaka and the Indus delta check point; exclude
  Kathmandu, Lhasa, Nagpur and the southern peninsula check point. The catalogue
  entry, name, translation and card facts have not changed.
- `node tests/test_areas.cjs`: registry / coordinate / source / component tests.
  `node tests/visual_indo_gangetic.mjs`: selected contour and camera, card,
  outside-globe attribution and clearing after deselection in both viewport sizes.
