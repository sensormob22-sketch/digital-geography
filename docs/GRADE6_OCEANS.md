# Grade 6: four ocean outlines

The Grade 6 school view uses the four catalogued oceans. The Pacific, Atlantic and Indian Ocean are continued to the Antarctic land coast instead of ending at the latitude of the Southern Ocean. This is a classroom display convention, not a claim about modern naming or IHO standard limits.

- Source: [Natural Earth 1:10m marine polygons](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-geography-marine-polys/) and [Natural Earth 1:10m land](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/), version 5.1.2, [public domain](https://www.naturalearthdata.com/about/terms-of-use/).
- Southward sectors follow the shared Natural Earth divisions near 166.066381° E, 68.077713° W and 19.615837° E. The continuation is clipped to the Natural Earth land geometry, including the Antarctic coast. Permanent floating shelves are not treated as land.
- The Pacific includes both its northern and southern divisions on both sides of 180°. The Arctic includes the core, Beaufort, Chukchi, East Siberian, Laptev, Kara, Barents, Greenland and Lincoln seas, but not the Bering Sea. The display suppresses only artificial cut edges at ±180°, not real maritime or coastal edges.
- Rebuild using `/usr/bin/python3 scripts/generate-grade6-oceans.py > public/globus/grade6-ocean-areas.js` (GDAL/OGR). Reproduction checks valid polygons and points on both sides of the antimeridian and both sides of the Antarctic coastline.
