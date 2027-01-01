# the spin's pictures for the page: lens_spin_mix.py <folder of f000.png ...> . Writes assets/home/spin3-l, spin3-s, and spin3.json
import glob, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'home'); SRC = sys.argv[1]
def one(f):
    p = Image.open(f).convert('RGBA'); i = int(os.path.basename(f)[1:4]); p = p.convert('RGBa')   # shrunk with its edge weighed in, or a dark rim shows
    for d, z, q in (('spin3-l', 760, 76), ('spin3-s', 540, 70)): p.resize((z, z), Image.LANCZOS).convert('RGBA').save(os.path.join(OUT, d, '%02d.webp' % i), quality=q, method=6)
if __name__ == '__main__':
    for d in ('spin3-l', 'spin3-s'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
    with ProcessPoolExecutor(6) as ex: list(ex.map(one, sorted(glob.glob(SRC + '/f*.png'))))
    w = {}; [w.update(json.load(open(f))) for f in glob.glob(SRC + '/where-*.json')]; json.dump(w, open(SRC + '/where.json', 'w'))
    open(os.path.join(OUT, 'spin3.json'), 'w').write(subprocess.check_output([sys.executable, os.path.join(HERE, 'lens_spin_move.py'), '--page', SRC + '/where.json'], text=True).strip())
