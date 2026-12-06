#!/usr/bin/env python3
"""Public CC0 / CC-BY packs (open_picks.txt): write the convert job list, then (after convert.js and render.js) one manifest per pack.

    python3 tools/model-packs/open_manifest.py <work> jobs       -> <work>/open/jobs.json   (sources are the clones in <work>/gh/)
    python3 tools/model-packs/open_manifest.py <work> manifest   -> <work>/manifest.<pack>.json
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LICENCE_URL = {'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC-BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
               'CC-BY 3.0': 'https://creativecommons.org/licenses/by/3.0', 'CC-BY': 'https://creativecommons.org/licenses/by/3.0'}
PACKS = {
    'kenney': ('Kenney', 'https://kenney.nl', 'All CC0 1.0 (public domain), from the KenneyNL starter kits and the Kenney models in pmndrs/market-assets on GitHub.'),
    'kaykit': ('KayKit', 'https://kaylousberg.com', 'By Kay Lousberg, all CC0 1.0 (public domain), from the KayKit-Game-Assets packs on GitHub.'),
    'samples': ('glTF Sample Assets', 'https://github.com/KhronosGroup/glTF-Sample-Assets', 'Khronos Group sample models, CC0 1.0 or CC-BY 4.0 as marked. CC-BY models must keep this credit.'),
    'market': ('pmndrs market', 'https://github.com/pmndrs/market-assets', 'Models shared on market.pmnd.rs, CC0 or CC-BY as listed there. CC-BY models must keep this credit.'),
}


def read():
    models, entries = {}, []
    for raw in open(os.path.join(HERE, 'open_picks.txt'), encoding='utf-8'):
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        p = [x.strip() for x in line.split('|')]
        if p[0].startswith('MODEL '):
            key = p[0][6:].strip()
            models[key] = {'key': key, 'pack': p[1], 'path': p[2], 'title': p[3], 'creator': p[4], 'licence': p[5], 'source': p[6]}
        else:
            entries.append({'key': p[0], 'set': p[1], 'group': p[2], 'kind': p[3], 'item': p[4], 'standin': p[5] == '1',
                            'tags': [t.strip() for t in p[6].split(',') if t.strip()]})
    for e in entries:
        if e['key'] not in models:
            sys.exit('entry names a model with no MODEL line: ' + e['key'])
    return models, entries


def main(work, mode):
    models, entries = read()
    od = os.path.join(work, 'open')
    if mode == 'jobs':
        os.makedirs(od, exist_ok=True)
        jobs = [{'key': m['key'], 'src': os.path.join(work, 'gh', m['path'])} for m in models.values()]
        missing = [j['key'] for j in jobs if not os.path.exists(j['src'])]
        json.dump([j for j in jobs if j['key'] not in missing], open(os.path.join(od, 'jobs.json'), 'w'), indent=1)
        print(len(jobs) - len(missing), 'jobs; source not cloned:', missing)
        return
    rep = json.load(open(os.path.join(od, 'glb', 'report.json')))
    for pack, (name, url, note) in PACKS.items():
        out = []
        for m in models.values():
            if m['pack'] != pack:
                continue
            glb, thumb = os.path.join(od, 'glb', m['key'] + '.glb'), os.path.join(od, 'thumb', m['key'] + '.webp')
            mine = [e for e in entries if e['key'] == m['key']]
            if not mine:
                continue
            if not (os.path.exists(glb) and os.path.exists(thumb)) or rep.get(m['key'], {}).get('error'):
                print('skipped (no converted file or thumbnail):', m['key'])
                continue
            out.append({'key': m['key'], 'glb': glb, 'thumb': thumb, 'id': pack + ':' + m['key'].split('-', 1)[1], 'title': m['title'],
                        'tris': rep[m['key']]['tris'], 'provider': pack, 'licence': m['licence'], 'creator': m['creator'], 'source': m['source'],
                        'attribution': '"%s" by %s, %s. Licence at %s' % (m['title'], m['creator'], m['source'], LICENCE_URL[m['licence']]),
                        'entries': [{k: e[k] for k in ('set', 'group', 'kind', 'item', 'standin', 'tags')} for e in mine]})
        json.dump({'pack': pack, 'name': name, 'url': url, 'note': note, 'models': out},
                  open(os.path.join(work, 'manifest.%s.json' % pack), 'w'), ensure_ascii=False, indent=1)
        print('%s: %d models, %d catalogue entries' % (pack, len(out), sum(len(m['entries']) for m in out)))


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[2] not in ('jobs', 'manifest'):
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
