import * as M from '../docs/music.js';
import * as O from '../docs/openfret.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// chord shapes: pitch classes must be chord tones, root present, 4+ sounding strings
const T = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], add9: [0, 4, 7, 2], sus4: [0, 5, 7], sus2: [0, 2, 7] };
for (const [name, fr] of Object.entries(M.CHORDS)) {
  const m = name.match(/^([A-G])(.*)$/); const root = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  const tones = new Set(T[m[2]].map((x) => (root + x) % 12));
  const notes = M.chordNotes(name).filter((x) => x !== null);
  ok(notes.every((n) => tones.has(n % 12)), `${name} has non-chord tone: ${notes.map(M.noteName)}`);
  ok(notes.some((n) => n % 12 === root), `${name} missing root`);
  ok(notes.length >= 4, `${name} too few strings`);
  ok(M.chordPairs(name).every(([s, f]) => s >= 1 && s <= 6 && f >= 1 && f <= 24), `${name} range`);
}
// protocol round trip: any set of (s,f>=1) survives left() -> decodeGrid()
let seed = 1; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let t = 0; t < 300; t++) {
  const set = new Map(); const n = Math.floor(rnd() * 20);
  for (let i = 0; i < n; i++) { const s = 1 + Math.floor(rnd() * 6), f = 1 + Math.floor(rnd() * 24); set.set(s * 100 + f, [s, f]); }
  const want = [...set.values()].map(([s, f]) => s * 100 + f).sort((a, b) => a - b);
  const got = O.decodeGrid(O.left([...set.values()])).map(([s, f]) => s * 100 + f).sort((a, b) => a - b);
  ok(JSON.stringify(want) === JSON.stringify(got), 'roundtrip ' + JSON.stringify(want));
}
// pitch detection on synthetic tones (incl. harmonics, like a plucked string)
const sr = 44100;
for (const f0 of [82.41, 110, 196, 246.94, 329.63, 659.25]) {
  const buf = new Float32Array(4096);
  for (let i = 0; i < buf.length; i++) buf[i] = 0.5 * Math.sin(2 * Math.PI * f0 * i / sr) + 0.25 * Math.sin(4 * Math.PI * f0 * i / sr) + 0.12 * Math.sin(6 * Math.PI * f0 * i / sr);
  const r = M.detectPitch(buf, sr);
  ok(r && Math.abs(1200 * Math.log2(r.freq / f0)) < 8, `pitch ${f0} -> ${r && r.freq}`);
}
ok(M.detectPitch(new Float32Array(4096), sr) === null, 'silence');
ok(M.freqToNote(440).midi === 69 && M.noteName(64) === 'E4', 'note math');
ok(M.bestPos(60)[1] >= 1 && M.midiAt(...M.bestPos(60)) === 60, 'bestPos');
console.log(fails ? `FAIL (${fails})` : 'music ok'); process.exit(fails ? 1 : 0);
