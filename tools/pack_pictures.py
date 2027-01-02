#!/usr/bin/env python3
"""Bundles the home page's moving pictures (the canvases in src/home.html) into files of about 350 KB, in the order the page needs them, so that they can come from the store's fast host (Shopify Files).
   python3 tools/pack_pictures.py      run it again after any change to those pictures or to their data- attributes
Writes assets/home/packs/dv-<set>-<hash>-<nn>.zip (plain, nothing is compressed twice) and assets/home/packs.json: for each set its files, and where each picture lies in them.
Then the new files go to Shopify: Admin API fileCreate with originalSource https://dispovision.com/assets/home/packs/<name>, filename <name>, contentType FILE; build.mjs puts the list into the page.
home.js (Seq) reads them from the store's host, and from this site's own copy if that fails. The order here must stay the one in Seq.fetch: the pictures a movement can start with come first (need)."""
import re, os, json, hashlib, io, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; OUT = ROOT + 'assets/home/packs/'; MOST = 350000
html = open(ROOT + 'src/home.html').read(); sets = {}; names = set()
for tag in re.findall(r'<canvas[^>]*>', html):
    at = lambda k: (re.search(r'\b' + k + r'="([^"]*)"', tag) or [0, ''])[1]
    if not at('data-dir'): continue
    keys = at('data-keys')
    first, soft, move, ext = int(at('data-from') or 0), int(at('data-soft') or 0), at('data-move'), at('data-ext') or 'webp'
    if move: sets[move] = json.load(open(ROOT + move.strip('/')))   # how it turns (lens_spin_move.py) goes into the page with the list
    if keys.endswith('.json'): sets[keys] = json.load(open(ROOT + keys.strip('/')))   # how the lens comes apart (lens_parts.py): the same
    for kind in ('data-dir', 'data-dir-x', 'data-dir-s'):
        d = at(kind)
        if not d or d in sets: continue
        n = int(at('data-n-s') or at('data-n')) if kind == 'data-dir-s' else int(at('data-n')); order = [n - 1] if move else []; need = 0
        if keys.endswith('.json'): order, need = sets[keys]['order'], sets[keys]['need']
        elif keys: order, need = list(range(n)), n   # all of them are needed from the start (home.js: Solid)
        for step in (16, 8, 4, 2, 1):
            order += [i for i in range(first, n, step) if i not in order]
            if step == (8 if move else 16) and not keys: need = len(order)
        packs, now = [], []
        for k, i in enumerate(order):
            p = ROOT + (at('data-dir-s') if i < soft else d).strip('/') + '/%02d.%s' % (i, ext); b = open(p, 'rb').read()
            if now and (k == need or sum(len(x[1]) for x in now) + len(b) > MOST and not (keys and len(order) <= need)): packs.append(now); now = []
            now.append((i, b))
        packs.append(now); key = d.strip('/').split('/')[-1]; h = hashlib.sha1(b''.join(b for q in packs for _, b in q)).hexdigest()[:6]; rows = []
        for k, q in enumerate(packs):
            z, row = io.BytesIO(), []
            with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as f:
                for i, b in q: f.writestr(zipfile.ZipInfo('%02d.%s' % (i, ext), (2027, 1, 1, 0, 0, 0)), b); row += [i, z.tell() - len(b), len(b)]
            z = z.getvalue(); name = 'dv-%s-%s-%02d.zip' % (key, h, k); os.makedirs(OUT, exist_ok=True); open(OUT + name, 'wb').write(z); names.add(name)
            for j in range(0, len(row), 3): assert z[row[j + 1]:row[j + 1] + row[j + 2]] == q[j // 3][1]
            rows.append([name] + row)
        sets[d] = rows; print(key, len(order), 'pictures,', len(packs), 'files,', sum(len(b) for q in packs for _, b in q) // 1024, 'KB; to start:', sum(len(b) for _, b in packs[0]) // 1024, 'KB')
for f in os.listdir(OUT):
    if f not in names: os.remove(OUT + f)
json.dump(sets, open(ROOT + 'assets/home/packs.json', 'w'), separators=(',', ':')); print(len(names), 'files')
