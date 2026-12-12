"""Combine independently checked country tables into the offline browser module.

Arguments: statistics JSON, capitals JSON, governments JSON, CLDR currencies
directory (currencies-{ru,be,en}.json), output JS. See COUNTRY_PROFILES.md.
"""
import json
import sys
from pathlib import Path

stats_file, capitals_file, government_file, cldr_dir, output = map(Path, sys.argv[1:])
read = lambda file: json.loads(file.read_text(encoding="utf-8"))
stats_doc = read(stats_file)
stats, capitals, governments = stats_doc["countries"], read(capitals_file), read(government_file)
assert len(stats) == 99 and stats.keys() == capitals.keys() == governments.keys()
langs = ("ru", "be", "en")
currency_codes = sorted({cur for stat in stats.values() for cur in stat["currencies"]})
cldr = {lang: read(cldr_dir / f"currencies-{lang}.json")["main"][lang]["numbers"]["currencies"]
        for lang in langs}
currency_names = {code: [cldr[lang][code]["displayName"] for lang in langs] for code in currency_codes}

def local(row):
    values = [row[locale] for locale in langs]
    assert all(v.strip() for v in values)
    return values

profiles = {}
for code in sorted(stats):
    st, cp, gv = stats[code], capitals[code], governments[code]
    assert st["totalAreaKm2"] > 0 and st["population"] > 0 and st["populationYear"] >= 2023
    assert st["currencies"]
    p = {
        "capital": local(cp), "capitalSource": cp["source"],
        "area": st["totalAreaKm2"], "areaSource": st["areaSource"],
        "population": st["population"], "populationYear": st["populationYear"],
        "populationSource": st["populationSource"],
        "government": gv["government"], "structure": gv["structure"], "governmentSource": gv["source"],
        "currencies": st["currencies"], "currencySource": stats_doc["sources"]["currency"]["url"],
    }
    if st.get("areaYear"):
        p["areaYear"] = st["areaYear"]
    if st.get("populationDate"):
        p["populationDate"] = st["populationDate"]
    if cp.get("type"):
        p["capitalType"] = cp["type"]
    if cp.get("related"):
        p["relatedCapitals"] = [
            {"type": x["type"], "name": local(x), "source": x["source"]} for x in cp["related"]
        ]
    if gv.get("note"):
        p["note"] = gv["note"]
    assert all(x.startswith("https://") for x in (p["capitalSource"], p["areaSource"],
                                                  p["populationSource"], p["governmentSource"], p["currencySource"]))
    profiles[code] = p

payload = {"profiles": profiles, "currencyNames": currency_names}
output.write_text("/* Generated country facts: see docs/COUNTRY_PROFILES.md for provenance. */\n"
                  "window.GLOBE_COUNTRY_PROFILE_DATA=" + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) +
                  ";\n", encoding="utf-8")
