// assets/zones.json: which country a time zone is in, for assets/site.js. Made from the time zone list every computer has. Run by hand when a country changes its zones: node tools/zones.mjs
import fs from 'fs';
const DIR = '/usr/share/zoneinfo/', at = {}, links = {};
for (const l of fs.readFileSync(DIR + 'zone.tab', 'utf8').split('\n')) { const [code, , zone] = l.split('\t'); if (zone && code[0] !== '#') at[zone] = code; }
for (const l of fs.readFileSync(DIR + 'tzdata.zi', 'utf8').split('\n')) { const [kind, to, from] = l.split(' '); if (kind === 'L') links[from] = to; }
// The names browsers use for some of them are older ones (Asia/Calcutta, Europe/Kiev), and they mean the same place.
for (const z of [...Object.keys(links), ...Intl.supportedValuesOf('timeZone')]) if (!at[z] && at[links[z]] && /\//.test(z) && !/^(Etc|SystemV)\//.test(z)) at[z] = at[links[z]];
fs.writeFileSync(new URL('../assets/zones.json', import.meta.url), JSON.stringify(Object.fromEntries(Object.entries(at).sort())) + '\n');
console.log(Object.keys(at).length + ' zones');
