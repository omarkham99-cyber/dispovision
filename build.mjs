// dispovision.com: a static site that sells the DispoVision Lens through the Color Precision Shopify store (Owen 12-18:
// "Can I just do a buy button from color precision on a new website?" "Yes build the site").
// This script copies what the site needs from the LIVE store, so the two stay the same:
//   assets/data.js   lens and cap set variants (ids, pictures), the caps photo layout (LAY), the nearest cap color (NEAR), the info boxes
//   index.html       src/index.html + the store's "Can't decide?" camera viewer section, as rendered
//   lens/index.html  src/lens.html
// Run: node build.mjs     (no keys: the store's public storefront interface answers without one)
import fs from 'fs'; import { fileURLToPath } from 'url';
const STORE = 'https://www.colorprecision.com', API = STORE + '/api/2026-10/graphql.json', HERE = fileURLToPath(new URL('.', import.meta.url));
const gql = async q => { const r = await fetch(API, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({query: q})}); const j = await r.json(); if (j.errors) throw new Error(JSON.stringify(j.errors)); return j.data; };
const V = 'variants(first:250){nodes{id availableForSale price{amount currencyCode} selectedOptions{name value} image{url width height}}}';
const d = await gql(`{ lens: product(handle:"dispovision-lens"){ title ${V} } caps: product(handle:"dispovision-cap-set"){ title ${V} } }`);
const num = id => id.split('/').pop(), opt = (v, n) => v.selectedOptions.find(o => o.name === n).value;
const lens = d.lens.variants.nodes.map(v => ({id: num(v.id), c: opt(v, 'Color'), m: opt(v, 'Mount'), img: v.image.url}));
const caps = d.caps.variants.nodes.map(v => ({id: num(v.id), c: opt(v, 'Color'), m: opt(v, 'Mount'), img: v.image.url}));
const uniq = a => [...new Set(a)];
if (lens.length !== 119 || caps.length !== 63) console.warn('variant counts changed:', lens.length, caps.length);
if (!lens.length || !caps.length) throw new Error('the store returned no lens or cap versions');

const prod = await (await fetch(STORE + '/products/dispovision-lens')).text();
const grab = (re, what) => { const m = prod.match(re); if (!m) throw new Error('not found on the lens page: ' + what); return m[1]; };
const LAY = JSON.parse(grab(/var LAY = (\{.*?\});/, 'LAY').replace(/'/g, '"'));
const NEAR = JSON.parse(grab(/var NEAR = (\{.*?\})/, 'NEAR').replace(/'/g, '"'));
const boxes = [...prod.matchAll(/product-block__bannerbanner_dv_\w+"\s*>.*?(<svg.*?<\/svg>).*?<h5[^>]*>(.*?)<\/h5>\s*<div>(.*?)<\/div>/gs)].map(m => ({icon: m[1].replace(/\s+/g, ' '), title: m[2].trim(), body: m[3].trim().replace(/\s+/g, ' ')}));
if (boxes.length !== 4) console.warn('info boxes found:', boxes.length);
if (!boxes.length) throw new Error('the info boxes were not found on the lens page');
const ships = (prod.match(/<p class="product-block product__text"\s*>(.*?)<\/p>/s) || [, 'Ships in January'])[1].trim();

// lens colors in the store's order, with the circle colors the store's viewer uses; cap colors in the lens colors' order
const HEX = {Black: '#070707', Pink: '#fec4dd', Blue: '#0f5ea0', Teal: '#5fccb7', Green: '#04af47', 'Army Green': '#6a7241', Yellow: '#f0c940', 'Burnt Orange': '#b7561f', Red: '#ac0300', Brown: '#5a3322', White: '#f3f3f1', 'The Dark Lord': '#b7561f'};
const colors = uniq(lens.map(v => v.c)).map(c => { const kind = c.startsWith('Classic ') ? 'classic' : 'eyeball', name = c.replace(/^(Classic|Eyeball) /, ''); if (!HEX[name]) throw new Error('no circle color for ' + c); return {name: c, short: name, kind, hex: HEX[name], slit: c === 'The Dark Lord'}; });
const CAPHEX = {Black: '#020303', 'Muted Lavender': '#E0D4E1', Blue: '#4477C5', Green: '#00A960', 'Matcha Green': '#9DC16E', 'Savannah Yellow': '#FFE073', Red: '#DB0001', Brown: '#9C6A51', White: '#FCFCFC'};
const have = uniq(caps.map(v => v.c)), capColors = [...Object.keys(CAPHEX).filter(c => have.includes(c)), ...have.filter(c => !CAPHEX[c])].map(c => ({name: c, hex: CAPHEX[c] || '#cccccc'}));
const price = v => ({amount: v.price.amount, currency: v.price.currencyCode});
const DV = {store: STORE, api: API, lens, caps, colors, mounts: uniq(lens.map(v => v.m)), capColors, LAY, NEAR, boxes, ships, lensPrice: price(d.lens.variants.nodes[0]), capsPrice: price(d.caps.variants.nodes[0])};
fs.writeFileSync(HERE + 'assets/data.js', '/* made by build.mjs from the live Color Precision store: do not edit */\nwindow.DV = ' + JSON.stringify(DV) + ';\n');

// the camera viewer, exactly as the store renders it
const page = await (await fetch(STORE + '/pages/dispovision')).text();
const a = page.indexOf('<div class="dvv" id="dvv"'), b = page.indexOf('</script>', a);
if (a < 0 || b < 0) throw new Error('the camera viewer was not found on the store page');
let viewer = page.slice(a, b + 9);
const link = "info.href = '/products/dispovision-lens' + (VARIANTS[l.key] ? '?variant=' + VARIANTS[l.key] : '');";
if (!viewer.includes(link)) throw new Error("the viewer's Info link changed: update build.mjs");
viewer = viewer.replace(link, "info.href = 'lens/?color=' + encodeURIComponent(l.label) + '&mount=' + encodeURIComponent(c[2]);   // this site's lens page, on this color and this camera's mount")
               .replace('href="/products/dispovision-lens"', 'href="lens/"');
const stamp = String(Date.now()).slice(0, -3);
const put = (src, out, map) => { let t = fs.readFileSync(HERE + src, 'utf8'); for (const [k, v] of Object.entries(map)) { if (!t.includes(k)) throw new Error(k + ' missing in ' + src); t = t.split(k).join(v); } fs.writeFileSync(HERE + out, t); };
const icon = lens[0].img + (lens[0].img.includes('?') ? '&' : '?') + 'width=96';   // the tab picture: the first lens, from the store
fs.mkdirSync(HERE + 'lens', {recursive: true});
put('src/index.html', 'index.html', {'<!--VIEWER-->': viewer, '{{V}}': stamp, '{{ICON}}': icon});
put('src/lens.html', 'lens/index.html', {'{{V}}': stamp, '{{ICON}}': icon});
console.log('built:', lens.length, 'lens versions,', caps.length, 'cap sets,', colors.length, 'colors,', DV.mounts.length, 'mounts,', boxes.length, 'info boxes, viewer', viewer.length, 'chars | ships:', ships, '| price', DV.lensPrice.amount, DV.capsPrice.amount);
