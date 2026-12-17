#!/usr/bin/env python3
"""Build the three Grade 8 coal outlines from reviewed WGS84 GeoJSON."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlparse

from osgeo import ogr

NAMES = {
    "pechora": "Печорский угольный бассейн",
    "tunguska": "Тунгусский угольный бассейн",
    "appalachian": "Аппалачский угольный бассейн",
}


def coordinates(data: dict):
    """Preserve components and holes; the renderer applies even-odd fill."""
    if data["type"] == "Polygon":
        return [data["coordinates"]]
    if data["type"] == "MultiPolygon":
        return data["coordinates"]
    raise ValueError(f"Expected Polygon or MultiPolygon, got {data['type']!r}")


def geographic_shape(data: dict, key: str):
    if data["type"] == "FeatureCollection":
        if len(data["features"]) != 1:
            raise ValueError(f"{key}: expected one basin feature")
        data = data["features"][0]
    if data["type"] != "Feature" or "crs" in data:
        raise ValueError(f"{key}: expected an RFC 7946 feature")
    source = data["properties"]["source"]
    if not isinstance(source, str) or urlparse(source).scheme != "https" or not urlparse(source).netloc:
        raise ValueError(f"{key}: missing permanent HTTPS source")
    shape = data["geometry"]
    geom = ogr.CreateGeometryFromJson(json.dumps(shape))
    if geom is None or geom.IsEmpty() or not geom.IsValid():
        raise ValueError(f"{key}: invalid or empty geometry")
    parts = coordinates(shape)
    quantized = []
    for polygon in parts:
        new_polygon = []
        for ring in polygon:
            if len(ring) < 4 or ring[0] != ring[-1] or not all(
                len(pt) == 2 and -180 <= pt[0] <= 180 and -90 <= pt[1] <= 90 for pt in ring
            ):
                raise ValueError(f"{key}: invalid RFC 7946 ring")
            new_ring = []
            for lon, lat in ring:
                pt = [round(lon, 5), round(lat, 5)]
                if not new_ring or new_ring[-1] != pt:
                    new_ring.append(pt)
            if len(new_ring) < 4:
                raise ValueError(f"{key}: quantization collapsed a ring")
            new_polygon.append(new_ring)
        quantized.append(new_polygon)
    check = ogr.CreateGeometryFromJson(json.dumps({"type": "MultiPolygon", "coordinates": quantized}))
    if check is None or not check.IsValid():
        raise ValueError(f"{key}: quantization changed polygon topology")
    return {"name": NAMES[key], "kind": "natural", "quality": "documented-coal",
            "source": source, "rings": [
                [[lat, lon] for lon, lat in ring]
                for polygon in quantized for ring in polygon]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path, help="directory with the three reviewed .geojson files")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    base = {}
    for key, name in NAMES.items():
        data = json.loads((args.inputs / (key + ".geojson")).read_text(encoding="utf-8"))
        if "crs" in data:
            raise ValueError(f"{key}: expected WGS84 longitude / latitude")
        base[name] = geographic_shape(data, key)
    args.output.write_text(
        "/* Reviewed coal geometry; see docs/grade8-coal-areas.md. */\n"
        "window.GLOBE_GRADE8_COAL_SUPPLEMENT=Object.freeze("
        + json.dumps(base, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        + ");\n", encoding="utf-8")


if __name__ == "__main__":
    main()
