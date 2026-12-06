#!/usr/bin/env python3
"""Poly Haven step 1: download the 1k glTF set of every model in ph_picks.txt into <work>/ph/raw/<id>/.

    python3 tools/model-packs/ph_fetch.py <work>

Hosts: api.polyhaven.com and dl.polyhaven.org (build time only; the app never calls them).
"""
import json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'model-catalogue-builder'}


def picks():
    out = []
    for line in open(os.path.join(HERE, 'ph_picks.txt'), encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        p = [x.strip() for x in line.split('|')]
        out.append({'ph': p[0], 'set': p[1], 'group': p[2], 'kind': p[3], 'item': p[4],
                    'tags': [t.strip() for t in (p[5] if len(p) > 5 else '').split(',') if t.strip()],
                    'standin': len(p) > 6 and p[6] == '1'})
    return out


def get(url, binary=True):
    for a in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                b = r.read()
            return b if binary else json.loads(b)
        except Exception as e:
            err = e
            time.sleep(2 * (a + 1))
    raise err


def one(args):
    raw, pid = args
    d = os.path.join(raw, pid)
    done = os.path.join(d, '.done')
    if os.path.exists(done):
        return pid, 'cached'
    try:
        g = get('https://api.polyhaven.com/files/' + pid, binary=False)['gltf']['1k']['gltf']
        os.makedirs(d, exist_ok=True)
        name = os.path.basename(g['url'])
        open(os.path.join(d, name), 'wb').write(get(g['url']))
        for rel, inc in g.get('include', {}).items():
            rel = os.path.normpath(rel)
            if rel.startswith('..') or os.path.isabs(rel):
                raise ValueError('bad include path ' + rel)
            p = os.path.join(d, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, 'wb').write(get(inc['url']))
        open(done, 'w').write(name)
        return pid, 'ok'
    except Exception as e:
        return pid, 'FAIL %s' % e


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    ph = os.path.join(sys.argv[1], 'ph')
    os.makedirs(os.path.join(ph, 'raw'), exist_ok=True)
    mp = os.path.join(ph, 'models.json')
    if not os.path.exists(mp):
        open(mp, 'wb').write(get('https://api.polyhaven.com/assets?t=models'))
    meta = json.load(open(mp))
    ids = sorted({p['ph'] for p in picks()})
    print(len(ids), 'models; not on Poly Haven:', [i for i in ids if i not in meta])
    with ThreadPoolExecutor(8) as ex:
        res = list(ex.map(one, [(os.path.join(ph, 'raw'), i) for i in ids if i in meta]))
    print('failed:', [r for r in res if r[1].startswith('FAIL')])
