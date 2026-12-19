# Grade 11: geoecology layers

The lithosphere, hydrosphere and biosphere change groups activate only on selection. A glyph distinguishes the subject of each entry. Outlines or open lines add context when there is a source with geographically appropriate scope. No invented fixed outline is displayed for the Great Pacific Garbage Patch (NOAA describes its extent as variable), or for broad degradation examples without a matching source.

| Object | Geometry/source |
| --- | --- |
| Borneo | Natural Earth 1:50m land v5.1.2 (public domain); island coast, not deforestation extent. |
| Congo River basin | GRDC (2020), *GRDC Major River Basins*. Global Runoff Data Centre. 2nd rev. ed. Koblenz: Federal Institute of Hydrology. GRDC MRBID 1209. This product incorporates data from HydroSHEDS ([Lehner & Grill, 2013](https://doi.org/10.1002/hyp.9740)); WWF © 2006–2013 under licence, without WWF warranty. [GRDC dataset and terms](https://mrb.grdc.bafg.de/). |
| Himalayan belt | Hasterok et al. (2022), [Global Tectonic Plates and Provinces](https://doi.org/10.5281/zenodo.6586972), province 348, Himalayan Orogenic Belt, CC BY 4.0; geographic reference, not an event extent. |
| Iceland | Jóhannesson & Sæmundsson, *Tectonic Map of Iceland*, 1:600 000, revised 2009, Icelandic Institute of Natural History, [geological maps](https://www.natt.is/en/resources/geospatial-data/geological-maps), CC BY 4.0. Active rift and flank lines, simplified without connecting separate systems. |
| Chuquicamata | Separate ODbL 1.0 derivative from [OpenStreetMap way 886558255 v2](https://www.openstreetmap.org/way/886558255). © OpenStreetMap contributors. |
| Serengeti–Mara | Veldhuis et al., [Science (2019)](https://doi.org/10.1126/science.aav0564); [Dryad, CC0](https://doi.org/10.5061/dryad.b303788); [GSME ecosystem boundary](https://serengetidata.weebly.com/boundaries.html). Simplified 500 m in EPSG:32736 before reprojection to WGS84. Ecosystem boundary, not the boundary of a single park. |
| El Niño | [NOAA CPC Niño 3.4 monitoring region](https://cpc.ncep.noaa.gov/products/outreach/glossary.shtml): 5° S–5° N, 170–120° W. Observation region, not an event footprint. |
| Aral Sea, Lake Chad, Great Barrier Reef, Madagascar | Existing physical outlines, used as geographic context (not historical shrinkage or changing ecosystem extent). |
| Ganges | Existing Natural Earth 1:50m river line; not interpreted as the downstream extent of pollution. |

Regenerate the network-fetched subsets with `/usr/bin/python3 scripts/generate-grade11-geoeco.py . --write` where GDAL/OGR is available.
