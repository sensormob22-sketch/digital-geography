#!/usr/bin/env python3
"""Bind Natural Earth 5.1.2 populated-place points to the audited sovereign profiles."""
import json
import sys
import unicodedata
from pathlib import Path

source = json.loads(Path(sys.argv[1]).read_text())
profiles = json.loads(Path(sys.argv[2]).read_text().split('=', 1)[1].strip().rstrip(';'))['profiles']
# Capitals with a known dataset classification lag: names cross-checked against profiles.
override = {'bi': 1159146001, 'ss': 1159149449}
def normal(name):
    return ''.join(c for c in unicodedata.normalize('NFD', name.casefold()) if c.isalnum())
def names(prop):
    return {normal(prop.get(k) or '') for k in ('NAME', 'NAME_EN', 'NAMEASCII')}
by_iso = {}
for feature in source['features']:
    prop = feature['properties']
    by_iso.setdefault((prop.get('ISO_A2') or '').lower(), []).append(feature)
def position(iso, name, first=False):
    candidates = []
    for feature in by_iso.get(iso, []):
        p = feature['properties']
        if first and iso in override:
            if p['NE_ID'] != override[iso]:
                continue
        elif (first and p['ADM0CAP'] != 1) or normal(name) not in names(p):
            continue
        candidates.append(feature)
    if len(candidates) != 1:
        raise ValueError(f'{iso}: expected one capital point for {name}, got {len(candidates)}')
    lon, lat = candidates[0]['geometry']['coordinates']
    return [lat, lon, candidates[0]['properties']['NE_ID']]
output = {}
for iso, profile in profiles.items():
    primary = profile['capital']
    row = [position(iso, primary[2], True)]
    for related in profile.get('relatedCapitals', []):
        # The map only marks additional cities with a current formal capital function.
        if related['type'] in ('legislative-capital', 'judicial-capital'):
            row.append(position(iso, related['name'][2]))
    output[iso] = row
print('/* Natural Earth 1:10m Populated Places v5.1.2 (public domain); see docs/COUNTRY_PROFILES.md. */')
print('window.GLOBE_COUNTRY_CAPITAL_COORDINATES='+json.dumps(output, separators=(',', ':'))+';')
