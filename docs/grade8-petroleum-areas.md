# Grade 8 petroleum-region outlines: source and scope

The seven outlines are generalized geological areas, not surveyed boundaries,
licensed blocks, proven reserve volumes, or individual hydrocarbon fields.

Source: U.S. Geological Survey, [World Petroleum Assessment](https://energy.usgs.gov/world-energy/),
[WORLD_PROV_CONVENTIONAL, layer 2](https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/World_Petroleum_Assessments/FeatureServer/2).
The source classification and province codes are also published in the
[USGS DDS-60 master list](https://pubs.usgs.gov/dds/dds-060/ML.html).
USGS-produced geological province geodata are [U.S. public-domain federal data](https://data.usgs.gov/datacatalog/data/USGS%3A60ad2fa1d34e4043c850ed98).
No commercial field dataset or third-party map image is redistributed.

| Catalogue entry | USGS province selection |
| --- | --- |
| Западно-Сибирская | 1174 West Siberian Basin |
| Волго-Уральская | 1015 Volga-Ural Region |
| Тимано-Печорская | 1008 Timan-Pechora Basin |
| Персидского залива | 2021 Greater Ghawar, 2022 Qatar Arch, 2024 Mesopotamian Foredeep, 2030 Zagros Fold Belt. Core producing provinces around the gulf, with inland portions of those same geological units; not the outline of gulf waters. |
| Мексиканская | 5300 Burgos, 5301 Tampico-Misantla, 5302 Veracruz, 5304 Saline-Comalcalco, 5305 Villahermosa, 5306 Macuspana, 5307 Campeche-Sigsbee. The Mexican margin covered by these basins, not the entire Gulf of Mexico petroleum system (does not add the independent U.S. Gulf province). |
| Западно-Африканская | 7183 Gulf of Guinea, 7192 Niger Delta, 7203 West-Central Coastal. A Gulf of Guinea–Angola producing-basin grouping, not a single basin or every productive basin on the African Atlantic margin. |
| Северного моря | 4023 Horda-Norwegian-Danish, 4025 North Sea Graben, 4028 Mid-North Sea High, 4036 Anglo-Dutch. The North Sea geological setting, also including parts of its margins, not an administrative or maritime border. |

The non-one-to-one names are cartographic groupings of named USGS geological
units, not new authoritative boundary definitions. No artificial connector or
buffer is used. Gaps between non-adjoining units remain. Sources for checking
the three Russian outlines include the [Volga-Ural / Timan-Pechora assessment](https://pubs.usgs.gov/fs/2022/3070/fs20223070.pdf)
and [West Siberian assessment](https://pubs.usgs.gov/fs/2022/3047/fs20223047.pdf).

## Rebuild

Query the layer's `/query` endpoint via GET, with
`f=geojson&outFields=PROVCODE,PROVNAME&outSR=4326` and a SQL
`PROVCODE IN (...)` filter listing the 21 codes documented above. Snapshot
retrieved 16 December 2026, response SHA-256
`a7fabc7e193b1bb3a98b357c2e0ed585ab56299170a70a608bc64064c751a028`.
The live endpoint may be revised; a different response hash is not itself a
failure. Use Python and Shapely 2.2:

```sh
python scripts/build_grade8_petroleum_areas.py petroleum.geojson > public/globus/grade8-petroleum-areas.js
node tests/test_grade8_petroleum_areas.cjs
```

Dissolve by catalogue entry, simplify topologically at 0.018° in WGS84
(area comparison is in square degrees, not a surveyed area), then round to
four decimals and emit [latitude, longitude] open rings for the existing
orthographic renderer. The builder checks source validity, anchor
containment, and less than 0.8% symmetric difference for each simplification
before rounding. No external request is needed at runtime.

## Not mapped by this change

The three Russian coal basins still have point markers while the original
USGS [FSU Coal `basins.shp`](https://pubs.usgs.gov/of/2001/ofr-01-104/fsucoal/metadata/html/basins.htm)
files and redistribution conditions are verified. The Appalachian basin
similarly remains a point pending direct access to
[USGS coal-field data](https://pubs.usgs.gov/of/2012/1205/); the sampled ArcGIS
mirror uses Esri's commercial license and was not used. Do not substitute
the Tunguska *petroleum* province for the Tunguska coal basin. Iron-ore
deposit points, individual industry centers, and metallurgical groupings
are intentionally not reclassified as geological basins.
