# the spin's pictures for the page: lens_spin_mix.py <folder of f000.png ...> . Writes assets/home/spin4-s (all of them), spin4-l (the slow part, large), and spin4.json
import glob, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'home'); SRC = sys.argv[1]; sys.path.insert(0, HERE)
import lens_spin_move as m
ORDER, SMALL, _ = m.ship()
def one(n):
    p = Image.open('%s/f%03d.png' % (SRC, ORDER[n])).convert('RGBA').convert('RGBa')   # shrunk with its edge weighed in, or a dark rim shows
    for d, z, q in (('spin4-s', 540, 50),) + ((('spin4-l', 760, 56),) if n >= SMALL else ()): p.resize((z, z), Image.LANCZOS).convert('RGBA').save(os.path.join(OUT, d, '%02d.webp' % n), quality=q, method=6)
if __name__ == '__main__':
    for d in ('spin4-l', 'spin4-s'): os.makedirs(os.path.join(OUT, d), exist_ok=True)
    with ProcessPoolExecutor(4) as ex: list(ex.map(one, range(len(ORDER))))
    w = {}; [w.update(json.load(open(f))) for f in glob.glob(SRC + '/where-*.json')]; json.dump(w, open(SRC + '/where.json', 'w'))
    open(os.path.join(OUT, 'spin4.json'), 'w').write(subprocess.check_output([sys.executable, os.path.join(HERE, 'lens_spin_move.py'), '--page', SRC + '/where.json'], text=True).strip())
    print(len(ORDER), 'pictures,', SMALL, 'of them only small')
