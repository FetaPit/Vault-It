#!/usr/bin/env python3
"""Writes models/catalog.source.reuse.json and models/catalog.overrides.json from reuse.txt.

    python3 tools/model-packs/build_sources.py        (from the repo root, then: node tools/fetch-models.mjs)

reuse.txt lists catalogue entries that sit on Poly Pizza models the library already ships (close-match stand-ins
for common cars, generic vehicle types, liabilities) and FIX lines that point an existing item at a better model.
Neither file is written by tools/search-models.mjs, so a fresh search does not undo them.
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(HERE, '..', '..', 'models')
FIELDS = ('id', 'title', 'licence', 'attribution', 'creator', 'tris', 'tags', 'download', 'thumbnail', 'source')
FIRST_RANK = {'top100': 101, 'cars': 101, 'instruments': 101, 'collectibles': 101}   # after the ranked search lists
NEW_SET_RANK = 501   # sets with no search list: these entries sit after the bundled packs' own models (build_bundled.py ranks those from 1)


def slug(s):
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s.lower()))


def main():
    pool = json.load(open(os.path.join(HERE, 'polypizza_models.json'), encoding='utf-8'))['models']
    current = {}
    for f in sorted(os.listdir(MODELS)):
        if re.fullmatch(r'catalog\.source(\.(?!reuse)[a-z0-9]+)?\.json', f):
            src = json.load(open(os.path.join(MODELS, f), encoding='utf-8'))
            for m in src['models']:
                current[(m.get('set') or src.get('set') or 'top100', m['item'])] = m
    alias, entries, overrides, rank, seen = {}, [], [], dict(FIRST_RANK), set()
    for raw in open(os.path.join(HERE, 'reuse.txt'), encoding='utf-8'):
        line = raw.split('#')[0].strip() if '=' in raw and '|' not in raw else raw.strip()
        if not line or line.startswith('#'):
            continue
        if '|' not in line:
            name, mid = [x.strip() for x in line.split('=', 1)]
            alias[name] = pool[mid]
            continue
        p = [x.strip() for x in line.split('|')]
        if p[0] == 'FIX':
            sset, item = p[1].split(':', 1)
            was = current.get((sset, item))
            if not was:
                raise SystemExit('FIX names an item that is not in the source files: ' + p[1])
            overrides.append({'set': sset, 'item': item, 'was': {'id': was['id'], 'title': was['title']},
                              'model': {k: alias[p[2]][k] for k in FIELDS}})
            continue
        m, sset, group, kind, item, standin, tags = alias[p[0]], p[1], p[2], p[3], p[4], p[5] == '1', p[6]
        uid = sset + ':' + slug(item)
        if uid in seen or (sset, item) in current:
            raise SystemExit('Item listed twice in a set: ' + uid)
        seen.add(uid)
        e = {'set': sset, 'rank': 0, 'item': item, 'slug': ('' if sset == 'top100' else sset + '-') + slug(item),
             'kind': kind, 'group': group, 'standin': standin}
        if standin:
            e['standinFor'] = item
        e['match'] = 'stand-in' if standin else 'direct'
        e.update({k: m[k] for k in FIELDS})
        e['tags'] = [t.strip() for t in tags.split(',') if t.strip()] + list(m['tags'])
        entries.append(e)
    order = sorted(range(len(entries)), key=lambda i: (entries[i]['standin'], i))   # in each set: the plain types first, then named makes
    for i in order:
        e = entries[i]
        rank[e['set']] = rank.get(e['set'], NEW_SET_RANK)
        e['rank'] = rank[e['set']]
        rank[e['set']] += 1
    note = 'Written by tools/model-packs/build_sources.py from tools/model-packs/reuse.txt. Edit that file, not this one.'
    json.dump({'note': note, 'source': 'https://poly.pizza', 'found': len(entries), 'standins': sum(e['standin'] for e in entries), 'models': entries},
              open(os.path.join(MODELS, 'catalog.source.reuse.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({'note': note + ' Each override points an item at another model already in the library; tools/fetch-models.mjs applies them after reading the source files.',
               'overrides': overrides}, open(os.path.join(MODELS, 'catalog.overrides.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    by = {}
    for e in entries:
        by[e['set']] = by.get(e['set'], 0) + 1
    print('%d entries %s, %d overrides' % (len(entries), by, len(overrides)))


if __name__ == '__main__':
    main()
