#!/usr/bin/env python3
"""Model packs last step: copy converted models into models/ and write models/catalog.bundled.<pack>.json.

    python3 tools/model-packs/build_bundled.py <work>         (then: node tools/fetch-models.mjs)

Reads every <work>/manifest.<pack>.json. Files are named <item-slug>-<sha1 of content>.glb like the rest of the library.
A pack's files from an earlier run that are no longer listed are removed; nothing else in models/ is touched.
"""
import glob, hashlib, json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.normpath(os.path.join(HERE, '..', '..', 'models'))
FIRST_RANK = {'top100': 101, 'cars': 101, 'instruments': 101, 'collectibles': 101}
NEW_SET_RANK = 501   # build_sources.py ranks its entries from here in sets that have no search list


def slug(s):
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s.lower()))


def main(work):
    rank, uids = dict(FIRST_RANK), set()
    for f in sorted(glob.glob(os.path.join(MODELS, 'catalog.source*.json'))):   # ranks carry on after the fetched entries
        src = json.load(open(f, encoding='utf-8'))
        for m in src['models']:
            s = m.get('set') or src.get('set') or 'top100'
            if s in FIRST_RANK or m['rank'] < NEW_SET_RANK:   # in the new sets the packs' own models come first (ranks from 1)
                rank[s] = max(rank.get(s, 1), m['rank'] + 1)
            uids.add(s + ':' + slug(m['item']))
    manifests = sorted(glob.glob(os.path.join(work, 'manifest.*.json')))
    if not manifests:
        sys.exit('no manifest.*.json in ' + work)
    for mf in manifests:
        man = json.load(open(mf, encoding='utf-8'))
        out_path = os.path.join(MODELS, 'catalog.bundled.%s.json' % man['pack'])
        old = set()
        if os.path.exists(out_path):
            for m in json.load(open(out_path, encoding='utf-8'))['models']:
                old.update((m['file'], m['thumb']))
        records, files, total = [], set(), 0
        for m in man['models']:
            buf = open(m['glb'], 'rb').read()
            if buf[:4] != b'glTF':
                sys.exit('not a GLB: ' + m['glb'])
            stem = '%s-%s' % (slug(m['entries'][0]['item']), hashlib.sha1(buf).hexdigest()[:10])
            file, thumb = 'glb/%s.glb' % stem, 'thumb/%s.webp' % stem
            if file not in files:
                open(os.path.join(MODELS, file), 'wb').write(buf)
                shutil.copyfile(m['thumb'], os.path.join(MODELS, thumb))
                total += len(buf)
            files.update((file, thumb))
            for e in m['entries']:
                uid = e['set'] + ':' + slug(e['item'])
                if uid in uids:
                    sys.exit('item listed twice in a set: ' + uid)
                uids.add(uid)
                r = {'id': m['id'], 'uid': uid, 'set': e['set'], 'item': e['item'], 'title': m['title'], 'rank': 0,
                     'group': e['group'], 'kind': e['kind'], 'tags': e['tags'], 'tris': m['tris'], 'standin': bool(e.get('standin'))}
                if e.get('standin'):
                    r['standinFor'] = e['item']
                r.update({'provider': m['provider'], 'licence': m['licence'], 'creator': m['creator'], 'source': m['source'],
                          'attribution': m['attribution'], 'file': file, 'thumb': thumb, 'bytes': len(buf)})
                records.append(r)
        for i in sorted(range(len(records)), key=lambda i: (records[i]['standin'], i)):   # in each set: the model as itself first, then named makes
            r = records[i]
            rank[r['set']] = rank.get(r['set'], 1)
            r['rank'] = rank[r['set']]
            rank[r['set']] += 1
        for f in old - files:
            p = os.path.join(MODELS, f)
            if os.path.exists(p):
                os.remove(p)
        json.dump({'pack': man['pack'], 'name': man['name'], 'url': man['url'], 'note': man['note'],
                   'builtBy': 'tools/model-packs/build_bundled.py (edit the pick lists there, not this file)', 'models': records},
                  open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('%s: %d models (%.1f MB), %d catalogue entries, %d old files removed' % (man['pack'], len(files) // 2, total / 1e6, len(records), len(old - files)))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
