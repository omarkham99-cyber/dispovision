#!/usr/bin/env python3
"""The home page's still pictures come from the Color Precision store's Files (Owen's yes, 2027-01-02): 2 to 4 times as fast as GitHub on a slow line, and sent as AVIF.
   python3 tools/host_pictures.py          writes assets/home/hosted.json: each picture of the pages and the name it has in Files (with a code made from its bytes)
   python3 tools/host_pictures.py missing  also asks the store for each one, and lists those that are not there yet
   A picture changed or is new: run it, upload the missing ones to Files, then publish. The store fetches a picture from an address, and the site still has the old
   one: push the commit to a branch first, fileCreate with originalSource https://raw.githubusercontent.com/omarkham99-cyber/dispovision/<commit>/<path> and filename <name>, wait for READY, push to main. The build stops if a
   picture and its name don't belong together, so an old picture can never go on showing.
   The camera viewer's pictures (assets/dvv, without the -480 and -800 ones: the store makes those widths itself) are in Files under their own names, beside the store's own .jpg
   ones with a white background. They change: replace them there (fileUpdate with originalSource) and raise DVV in build.mjs."""
import hashlib, json, os, re, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); HOST = 'https://www.colorprecision.com/cdn/shop/files/'
text = ''.join(open(os.path.join(ROOT, f)).read() for f in ('src/home.html', 'src/software.html', 'build.mjs') if os.path.exists(os.path.join(ROOT, f)))
used = set(re.findall(r'/assets/home/[\w/-]+\.webp', text)) | {'/assets/home/row/' + f for f in os.listdir(os.path.join(ROOT, 'assets/home/row')) if f.endswith('.webp')}
used |= {'/assets/home/hero5-l/18.webp', '/assets/home/hero5-s/18.webp'}   # what the first lens stands on (home.css)
used -= {'/assets/home/hero-rest4.webp', '/assets/home/app-icon.webp', '/assets/home/app-icon-off.webp'}   # only with reduced motion; two tiny ones that home.js asks for itself
out = {}
for p in sorted(used):
    f = os.path.join(ROOT, p[1:])
    if not os.path.exists(f): continue
    out[p] = 'dv-pic-' + p[len('/assets/home/'):-5].replace('/', '-') + '-' + hashlib.sha1(open(f, 'rb').read()).hexdigest()[:6] + '.webp'
json.dump(out, open(os.path.join(ROOT, 'assets/home/hosted.json'), 'w'), indent=0)
print(len(out), 'pictures')
if 'missing' in sys.argv:
    dvv = [f for f in sorted(os.listdir(os.path.join(ROOT, 'assets/dvv'))) if f.endswith('.webp') and not re.search(r'-(480|800)\.webp$', f)]
    there = lambda n: subprocess.run(['curl', '-sI', '-o', '/dev/null', '-m', '20', '-H', 'Accept: image/avif,image/webp,*/*', '-w', '%{http_code}', HOST + n], capture_output=True, text=True).stdout == '200'
    names = [(p, n) for p, n in out.items()] + [('/assets/dvv/' + f, f) for f in dvv]
    with ThreadPoolExecutor(8) as ex: ok = list(ex.map(there, [n for _, n in names]))
    gone = [x for x, y in zip(names, ok) if not y]; print('in the store:', sum(ok), 'missing:', len(gone))
    for p, n in gone: print(p, n)
