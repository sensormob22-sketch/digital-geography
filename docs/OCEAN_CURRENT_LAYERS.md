# Ocean currents in Grades 6–7

All 13 catalogue currents are selectable on the physical globe. On selection, the site projects only that current's coastline-masked geographical raster and draws a separate central vector curve with an arrowhead downstream. Red marks warm currents, light blue cold currents. Rotating past the back hemisphere hides it; the grid and the line both wrap at 180°. The Equatorial Currents in the catalogue refer to their Pacific branches, as indicated by the catalogue markers. Selecting another object clears the current raster and arrow.

The latitude/longitude control tracks are an original educational digitization checked against [NOAA JetStream: Major Ocean Currents](https://www.noaa.gov/jetstream/ocean/circulations/jetstream-max-major-ocean-currents), its individual overlays and coastal reference; the Mozambique Channel's predominant poleward flow is checked against [Ridderinkhof et al. (2010)](https://doi.org/10.1029/2009JC005619). The raster is a smoothed distance corridor around the teaching axis, masked against [Natural Earth 1:50m land, v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson) (public domain). These colored bands do not represent a fixed current width, monthly velocity field or real-time measurements. No image from NOAA is reproduced on the site.

Each short card shows location, predominant direction and temperature class in RU/BE/EN. The three numerical facts are scoped to their sources: [NOAA's typical maximum surface speed for the Gulf Stream](https://oceanservice.noaa.gov/facts/gulfstreamspeed.html); [the cDrake mean transport estimate through Drake Passage](https://doi.org/10.1002/2016GL070319) for the Antarctic Circumpolar Current; and the mean of the named mooring study for the Mozambique Channel, not a constant instantaneous flow. References appear as one compact source link per card.

## Reproduce

From repository root, with NumPy, Shapely 2 and SciPy:

```sh
python scripts/prepare-ocean-current-rasters.py ne_50m_land.geojson > public/globus/ocean-current-data.js
```

The script verifies the land file digest and dense vector coastline coverage, applies the land mask to the 0.25° cell grid, and stores each alpha raster as sparse row runs. The arrow remains a vector calculated from the projected downstream tangent, independently of the raster.
