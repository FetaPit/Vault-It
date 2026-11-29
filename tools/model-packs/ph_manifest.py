#!/usr/bin/env python3
"""Poly Haven steps: write the convert job list, then (after convert.js and render.js) the pack manifest.

    python3 tools/model-packs/ph_manifest.py <work> jobs       -> <work>/ph/jobs.json
    python3 tools/model-packs/ph_manifest.py <work> manifest   -> <work>/manifest.polyhaven.json
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from ph_fetch import picks  # noqa: E402

CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'


def main(work, mode):
    ph = os.path.join(work, 'ph')
    ids = []
    for p in picks():
        if p['ph'] not in ids:
            ids.append(p['ph'])
    if mode == 'jobs':
        jobs = []
        for i in ids:
            done = os.path.join(ph, 'raw', i, '.done')
            if os.path.exists(done):
                jobs.append({'key': i, 'src': os.path.join(ph, 'raw', i, open(done).read().strip())})
            else:
                print('not downloaded:', i)
        json.dump(jobs, open(os.path.join(ph, 'jobs.json'), 'w'), indent=1)
        print(len(jobs), 'jobs')
        return
    meta = json.load(open(os.path.join(ph, 'models.json')))
    rep = json.load(open(os.path.join(ph, 'glb', 'report.json')))
    models = []
    for i in ids:
        glb, thumb = os.path.join(ph, 'glb', i + '.glb'), os.path.join(ph, 'thumb', i + '.webp')
        if not (os.path.exists(glb) and os.path.exists(thumb)) or rep.get(i, {}).get('error'):
            print('skipped (no converted file or thumbnail):', i)
            continue
        m = meta[i]
        title = re.sub(r'\s+0?\d+$', '', m['name']).strip()
        by = ', '.join(m.get('authors', {}).keys()) or 'Poly Haven'
        src = 'https://polyhaven.com/a/' + i
        extra = list(m.get('tags', []))[:8]
        models.append({'key': i, 'glb': glb, 'thumb': thumb, 'id': 'ph:' + i, 'title': title, 'tris': rep[i]['tris'],
                       'provider': 'polyhaven', 'licence': 'CC0 1.0', 'creator': by, 'source': src,
                       'attribution': '"%s" by %s, %s. Licence at %s' % (title, by, src, CC0),
                       'entries': [{'set': p['set'], 'group': p['group'], 'kind': p['kind'], 'item': p['item'], 'standin': p['standin'],
                                    'tags': p['tags'] + [t for t in extra if t not in p['tags']]} for p in picks() if p['ph'] == i]})
    json.dump({'pack': 'polyhaven', 'name': 'Poly Haven', 'url': 'https://polyhaven.com',
               'note': 'All CC0 1.0 (public domain). Credit is not required; we give it anyway.', 'models': models},
              open(os.path.join(work, 'manifest.polyhaven.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(models), 'models,', sum(len(m['entries']) for m in models), 'catalogue entries')


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[2] not in ('jobs', 'manifest'):
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
