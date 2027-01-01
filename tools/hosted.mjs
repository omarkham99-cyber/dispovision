// Still pictures are shown from the Color Precision store's Files: 2 to 4 times as fast as GitHub on a slow line (Owen's yes, 2027-01-02). assets/home/hosted.json says which
// (tools/host_pictures.py writes it and tells which are not there yet). A name holds a code made from the picture itself: if the two don't belong together, the build stops here.
import fs from 'fs'; import crypto from 'crypto';
const ROOT = new URL('../', import.meta.url), HOST = 'https://www.colorprecision.com/cdn/shop/files/', names = JSON.parse(fs.readFileSync(new URL('assets/home/hosted.json', ROOT), 'utf8'));
for (const [path, name] of Object.entries(names)) { const code = crypto.createHash('sha1').update(fs.readFileSync(new URL('.' + path, ROOT))).digest('hex').slice(0, 6); if (!name.endsWith('-' + code + '.webp')) throw new Error(path + ' changed: run tools/host_pictures.py and put the new picture in the store\'s Files'); }
for (const f of ['assets/home.css', 'assets/home.js']) for (const [n] of fs.readFileSync(new URL(f, ROOT), 'utf8').matchAll(/dv-pic-[\w-]+\.webp/g)) if (!Object.values(names).includes(n)) throw new Error(f + ' names an old picture: ' + n);
export const hosted = html => html.replace(/(?<![\w.])(\/assets\/home\/[\w\/-]+\.webp)(\?v=\w+)?/g, (all, path) => names[path] ? HOST + names[path] : all);
