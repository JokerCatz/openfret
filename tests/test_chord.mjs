import * as M from '../docs/music.js';
const sr = 48000, N = 16384; let fails = 0, total = 0; const bad = [];
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function strum(midis, noise = 0.02) {
  const b = new Float32Array(N);
  midis.forEach((m, k) => {
    const f = M.midiToFreq(m), t0 = k * 0.012 * sr;     // strum offset
    for (let i = t0 | 0; i < N; i++) {
      const t = (i - t0) / sr; let s = 0;
      for (let h = 1; h <= 6; h++) s += Math.sin(2 * Math.PI * f * h * t + h) / h * Math.exp(-t * (2 + h));
      b[i] += 0.2 * s;
    }
  });
  for (let i = 0; i < N; i++) b[i] += noise * (rnd() - 0.5);
  return b;
}
for (const name of Object.keys(M.CHORDS)) {
  const notes = M.chordNotes(name).filter((x) => x !== null);
  const r = M.detectChord(strum(notes), sr); total++;
  const want = new Set(notes.map((n) => n % 12));
  const m = name.match(/^([A-G])(.*)$/), root = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  const got = r && M.pcsOf(r.root, r.type);
  // accept exact name, or same pitch-class set (e.g. Cadd9 vs C), or same root with a superset/subset by one tone
  const sameRoot = r && r.root === root;
  const ok = r && (r.name === name || (got.size === want.size && [...want].every((x) => got.has(x))) || (sameRoot && [...got].filter((x) => !want.has(x)).length <= 1 && [...want].filter((x) => !got.has(x)).length <= 1));
  if (!ok) { fails++; bad.push(`${name} -> ${r && r.name} (${r && r.score.toFixed(2)})`); }
}
// exact-name check for the plain triads (most important)
for (const name of ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F']) {
  const r = M.detectChord(strum(M.chordNotes(name).filter((x) => x !== null)), sr); total++;
  if (!r || r.name !== name) { fails++; bad.push(`EXACT ${name} -> ${r && r.name}`); }
}
// silence / noise
if (M.detectChord(new Float32Array(N), sr) !== null) { fails++; bad.push('silence'); }
console.log(bad.join('\n') || 'no mismatches'); console.log(fails ? `FAIL ${fails}/${total}` : `chord ok (${total})`); process.exit(fails ? 1 : 0);
