import fs from 'node:fs';
const dir = new URL('../docs/i18n/', import.meta.url);
const langs = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const D = Object.fromEntries(langs.map((l) => [l, JSON.parse(fs.readFileSync(new URL(l + '.json', dir), 'utf8'))]));
let fails = 0; const bad = (m) => { fails++; console.log('FAIL', m); };
const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
for (const l of langs) {
  for (const k of Object.keys(D.en)) {
    if (!(k in D[l])) { bad(`${l} missing ${k}`); continue; }
    if (ph(D[l][k]) !== ph(D.en[k])) bad(`${l} placeholder mismatch ${k}`);
    if (!D[l][k].trim()) bad(`${l} empty ${k}`);
    if (k.startsWith('dev.') && k !== 'dev.th' && k !== 'dev.h' && k !== 'dev.link' && D[l][k].split('|').length !== 2) bad(`${l} ${k} needs one "|"`);
  }
  for (const k of Object.keys(D[l])) if (!(k in D.en)) bad(`${l} extra ${k}`);
}
// every key used in code/markup exists
const src = ['index.html', 'demos.js', 'openfret.js', 'music.js'].map((f) => fs.readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8')).join('\n');
const used = new Set([...src.matchAll(/data-i18n(?:-ph)?="([\w.]+)"/g)].map((m) => m[1]));
for (const m of src.matchAll(/\bt\('([\w.]+)'/g)) used.add(m[1]);
for (const id of [...src.matchAll(/\{ id: '(\w+)'/g)].map((m) => m[1])) { used.add(`demo.${id}.t`); used.add(`demo.${id}.d`); }
for (const k of used) if (!(k in D.en)) bad(`used but undefined: ${k}`);
const unused = Object.keys(D.en).filter((k) => !used.has(k) && !/^(dev\.(t2|poputar|populele|midi|web)|demo\.\w+\.[td])$/.test(k));
if (unused.length) console.log('note: unused keys', unused.join(', '));
// zh-CN must not contain Traditional-only characters we know of
for (const ch of '點擊麥風電連線體彈')  if (Object.values(D['zh-CN']).join('').includes(ch)) bad(`zh-CN contains traditional char ${ch}`);
console.log(fails ? `FAIL ${fails}` : `i18n ok (${langs.join(', ')}; ${Object.keys(D.en).length} keys)`); process.exit(fails ? 1 : 0);
