# Grade 9: canal geometry and attribution

Data asset: `public/globus/belarus-canals-osm.json`. Geometry is a separate
OpenStreetMap-derived database under ODbL 1.0; display the attribution
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
whenever one of these centrelines is drawn. The attribution/ODbL URL and
separate geometry file remain available without requiring an external map
or tiles. These are school-map centrelines, not navigation limits.

- [Dnieper–Bug Canal, OSM relation 9191876](https://www.openstreetmap.org/relation/9191876),
  v18, 9 directly connected canal ways, main channel from the Mukhavets
  side to the Pina side, west to east. Native centreline length about
  92.65 km. The Eurasian Economic Commission's
  [2021 navigation monitoring, p. 2](https://eec.eaeunion.org/upload/medialibrary/03e/Monitoring-vodnogo-transporta-18.05.pdf#page=2)
  distinguishes the 93.01-km named canal from the adjacent Mukhavets and
  Pina waterway sections; those rivers and the Brest–Pinsk extended route
  are not substituted for the named feature.
- [Augustów Canal, OSM relation 3404065](https://www.openstreetmap.org/relation/3404065),
  v39, 81 directly connected main-stream ways, Biebrza–Neman, crossing from
  Poland into Belarus. This includes the mapped navigation centreline in
  the rivers and lakes used by the canal, and excludes 12 side-stream or
  distributary ways. Native centreline length about 100.83 km. Its scope
  agrees with the full 101.2 km described by [Polish Waters](https://www.gov.pl/web/wody-polskie-bialystok/szlaki-zeglowne)
  and the [joint UNESCO tentative-list entry](https://whc.unesco.org/en/tentativelists/2101/).

The generator retrieves the native OSM JSON objects via each relation's
`/full.json` API. It orders connected ways by endpoints; it does not
interpolate gaps or add artificial connectors. The resulting continuous
WGS84 [longitude, latitude] line preserves endpoints and all four map
extrema. A local metric Douglas–Peucker simplification uses an 18 m
tolerance, followed by six-decimal rounding. The resulting 78 and 342
vertices are for map rendering and fitting; the measured source lengths
are scope checks, not precise official lengths. The single-line displays
preserve 99.92% and 99.44% of the respective mapped lengths, and the two
geometries are kept separate from Natural Earth's river and lake layers.

The reference generated asset is 10,113 bytes, SHA-256
`fa87b2e9d1d12c87b8137c5dec313d7a9ff0395f7aa8d0e32f3dc71319e4e878`.
For regeneration, save the two OSM API responses named `9191876.json` and
`3404065.json` optionally beside the working directory, then run the
generator with the desired output filename. If upstream relation versions
or topology change, review them rather than omitting the validation.
