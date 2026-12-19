# Belarus highlands: geography, grade 9

Four catalogue highlands use mapped boundaries in place of schematic envelopes or a point. Focus fits the complete outline (as for Novogrudok), with no fixed equal zoom across differently sized regions.

| Catalogue name | Label in the source map | SVG path | Matching region in the 2024 National Atlas, map 208 |
| --- | ---: | --- | --- |
| Витебская возвышенность | 3 | path49 | 842.23 |
| Новогрудская возвышенность | 25 | path27 | 843.44 |
| Минская возвышенность | 15 | path25 | 843.13 |
| Ошмянская возвышенность | 14 | path99 | 843.12 |

Contour source and attribution: Askirka, [Physiographic regions of Belarus.svg](https://commons.wikimedia.org/wiki/File:Physiographic_regions_of_Belarus.svg), 17 January 2011, depicting the 2001 scheme, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The extracted, georeferenced and simplified coordinate data in `public/globus/belarus-highland-outlines.js` are distributed under the same license. The 2024 atlas sheet supplied by the owner was used as a correspondence and visual cross-check, not digitized in this data file. This is the Belarusian footprint portrayed at the scale of these sources; it does not assert a cross-border extent.

The initial commercial GIS layer named [«Возвышенности»](https://services4.arcgis.com/VfRF4hhwHkdMf0Jv/ArcGIS/rest/services/%D0%92%D0%BE%D0%B7%D0%B2%D1%8B%D1%88%D0%B5%D0%BD%D0%BD%D0%BE%D1%81%D1%82%D0%B8/FeatureServer/0) has point geometry and was not used for boundaries. The previous Oshmyany representative point is outside the source polygon; it is replaced at display time with an interior point. Existing peaks, separate ridges and plains are not changed by this highland dataset.

## Reproduce

Use the [original SVG](https://upload.wikimedia.org/wikipedia/commons/2/25/Physiographic_regions_of_Belarus.svg) and [geoBoundaries BLR ADM0 snapshot](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/BLR/ADM0/geoBoundaries-BLR-ADM0.geojson) (2019 OpendataSoft/WFP national outline, OGL v3, used only for registration). Run:

```sh
python scripts/prepare-belarus-highland-outlines.py source.svg geoBoundaries-BLR-ADM0.geojson > public/globus/belarus-highland-outlines.js
```

The script pins both inputs by digest, uses robust affine then quadratic border matching, evaluates every sixth border sample out of the fit, checks each district label, validity, article-side national coverage, simplification difference below 0.8%, and each interior marker. Holding out these border samples produced 0.85 km median and 2.72 km p95 nearest-edge residual. This describes the registration against a generalized outline, not the precision of the physiographic delineations.
