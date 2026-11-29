#!/usr/bin/env python3
"""Turn the picks made in review.html into a source file tools/fetch-models.mjs downloads.

    python3 tools/model-packs/polypizza/picks_to_source.py picks.json      (repo root, on the laptop)
    node tools/fetch-models.mjs

Writes models/catalog.source.picks.json. Run it where static.poly.pizza answers plain downloads (the laptop); the cloud
sessions get a browser check from that host and cannot fetch from it.
"""
import glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'models'))
SEARCHED = ('top100', 'cars', 'instruments', 'collectibles')


def slug(s):
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s.lower()))


def main(picks_path):
    picks = json.load(open(picks_path, encoding='utf-8'))
    js = open(os.path.join(HERE, 'shortlist.js'), encoding='utf-8').read()
    items = {str(i['n']): i for i in json.loads(js[js.index('window.SHORTLIST=') + 17:js.rindex(';')])}
    taken = set()
    for f in glob.glob(os.path.join(MODELS, 'catalog.source*.json')) + glob.glob(os.path.join(MODELS, 'catalog.bundled*.json')):
        if f.endswith('catalog.source.picks.json'):
            continue
        d = json.load(open(f, encoding='utf-8'))
        for m in d['models']:
            taken.add((m.get('set') or d.get('set') or 'top100') + ':' + slug(m['item']))
    out, rank, skipped = [], {}, []
    for n, mid in sorted(picks.items(), key=lambda kv: int(kv[0])):
        it = items.get(str(n))
        c = next((x for x in (it or {}).get('cands', []) if x['id'] == mid), None)
        if not c:
            skipped.append('%s: not in the shortlist' % n)
            continue
        uid = it['set'] + ':' + slug(it['item'])
        if uid in taken:
            skipped.append('%s: the library already has this item in that set' % uid)
            continue
        taken.add(uid)
        rank[it['set']] = rank.get(it['set'], 301 if it['set'] in SEARCHED else 201)
        e = {'set': it['set'], 'rank': rank[it['set']], 'item': it['item'], 'slug': ('' if it['set'] == 'top100' else it['set'] + '-') + slug(it['item']),
             'kind': it['kind'], 'group': it['group'], 'standin': bool(it['standin'])}
        rank[it['set']] += 1
        if it['standin']:
            e['standinFor'] = it['item']
        e.update({'match': 'stand-in' if it['standin'] else 'direct', 'id': mid, 'title': c['title'],
                  'licence': 'CC0 1.0' if c['lic'].startswith('CC0') else c['lic'], 'attribution': c['attr'], 'creator': c['by'], 'tris': c['tris'],
                  'tags': c['tags'], 'download': c['glb'], 'thumbnail': c['thumb'], 'source': 'https://poly.pizza/m/' + mid})
        out.append(e)
    json.dump({'note': 'Picked by eye in tools/model-packs/polypizza/review.html. Written by picks_to_source.py.', 'source': 'https://poly.pizza',
               'found': len(out), 'standins': sum(e['standin'] for e in out), 'models': out},
              open(os.path.join(MODELS, 'catalog.source.picks.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('%d picks written to models/catalog.source.picks.json; skipped %d' % (len(out), len(skipped)))
    for s in skipped:
        print('  skipped', s)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
