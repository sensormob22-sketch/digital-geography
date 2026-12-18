# Flag markers on the globe

A selected country displays one fixed 28 × 21 CSS pixel flag marker. The marker's geographic center is inside the source territory. Orthographic projection refreshes its screen position as the globe moves and hides it on the far hemisphere or outside the viewport. It is not interactive; existing country, capital, and economic-centre selections remain the way to navigate. Grade 8 and direct capital selection use their existing collision-aware anchor. The precomputed interior points provide destination-sensitive fallbacks for sovereign countries in other catalogue sections, including microstates. A small state's geographic territory can be smaller than the fixed-size glyph; the marker center, not every icon pixel, denotes the country. No territorial or dependency marker is added just because it has its own flag.

## Reproducible anchors

The [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain [Admin 0 countries v5.1.2 at 1:10m](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson) source SHA-256 is `239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255`. The globe's [world-atlas 2.0.2](https://github.com/topojson/world-atlas) 1:50m TopoJSON is the second source (`04342cdc1e3016bcd7db1630de95684d67b79fe3c8c460321e87aef469502394` for current generated file). Boundaries are Natural Earth's generalized data, not a local survey or a position on territorial disputes.

For each sovereign ISO alpha-2 registry entry, the generator pairs Natural Earth `ISO_A2_EH` / `ISO_N3_EH` with the map's numeric ID, intersects 1:10m and 1:50m shapes, and finds an interior point in the largest common land component. The search maximizes approximate border clearance after adjusting longitude scale for latitude and excludes polygon holes. A grade 8 catalogue point is retained only if it lies within that same component and has at least 40% of the maximal clearance, reducing movement from the existing view. Otherwise the verified point is used; country focus still frames linked cities in grade 8. This yields 99 points valid in both sources. The Vatican's tiny 1:50m shape is displaced enough to have no common area, so its independent 1:10m anchor and unchanged source outline are used on focus instead.

```sh
# Requires Python with Shapely 2.x and generated public/globus/world-50m.json
python scripts/build-country-flag-anchors.py /path/to/ne_10m_admin_0_countries.geojson \
  > public/globus/country-flag-anchors.js
node tests/test_country_flags.cjs
```

All runtime data and individual flag SVG files are served locally and included in the offline precache. SVG attribution is kept in `public/assets/flags/`.
