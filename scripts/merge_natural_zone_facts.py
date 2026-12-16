"""Lint and serialize draft RU/BE/EN cards; keep the two polar contexts under one curriculum category."""
from pathlib import Path
import csv, json
from collections import Counter
import sys
if len(sys.argv)!=3: raise SystemExit('usage: merge_natural_zone_facts.py GEOMETRY_JSON OUTPUT_JSON')
langs = ('ru','be','en')
fields = ('position','climate','soils','vegetationLandscape','animals')
labels = {
 'ru': ['Где находится','Климат','Почвы','Растительность и ландшафт','Животные'],
 'be': ['Дзе знаходзіцца','Клімат','Глебы','Расліннасць і ландшафт','Жывёлы'],
 'en': ['Where it occurs','Climate','Soils','Vegetation and landscape','Wildlife'],
}
seen = Counter()
cards = {}
for row in csv.reader((Path(__file__).parent/'data/natural-zones/facts.tsv').open(encoding='utf-8'),delimiter='\t'):
    idx, lang, name, *facts = row
    seen[(int(idx),lang)]+=1
    assert lang in langs and 1 <= int(idx) <= 11
    assert len(facts) == len(fields)
    assert all(5 <= len(t) <= 135 and '<' not in t and 'http' not in t for t in (name,*facts)),row
    cards.setdefault(idx,{'curriculumId':min(10,int(idx)), 'text':{}})['text'][lang]={'name':name, **dict(zip(fields,facts))}
assert seen == {(i,l):1 for i in range(1,12) for l in langs}
assert len({v['curriculumId'] for v in cards.values()}) == 10
payload=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
payload.update(labels={l:dict(zip(fields,ls)) for l,ls in labels.items()},cards=cards)
Path(sys.argv[2]).write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(f'{len(seen)} localized cards, {len(cards)} geographic variants, 10 curriculum categories and {len(fields)} fact fields.')
