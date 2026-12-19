// Music theory helpers, pitch detection and a tiny synth. No dependencies.
// Standard guitar tuning; string 1 = high E (assumption — verify on the device).
export const OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export const pcName = (pc) => NAMES[((pc % 12) + 12) % 12];
export const midiAt = (s, f) => OPEN[s] + f;
export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);

// frets for strings 6,5,4,3,2,1 ; -1 = muted
export const CHORDS = {
  C: [-1, 3, 2, 0, 1, 0], G: [3, 2, 0, 0, 0, 3], D: [-1, -1, 0, 2, 3, 2], A: [-1, 0, 2, 2, 2, 0],
  E: [0, 2, 2, 1, 0, 0], Am: [-1, 0, 2, 2, 1, 0], Em: [0, 2, 2, 0, 0, 0], Dm: [-1, -1, 0, 2, 3, 1],
  F: [-1, -1, 3, 2, 1, 1], G7: [3, 2, 0, 0, 0, 1], C7: [-1, 3, 2, 3, 1, 0], A7: [-1, 0, 2, 0, 2, 0],
  D7: [-1, -1, 0, 2, 1, 2], E7: [0, 2, 0, 1, 0, 0], Fmaj7: [-1, -1, 3, 2, 1, 0], Cadd9: [-1, 3, 2, 0, 3, 0],
  Dsus4: [-1, -1, 0, 2, 3, 3], Asus2: [-1, 0, 2, 2, 0, 0], Bm: [-1, 2, 4, 4, 3, 2],
};
export const chordNotes = (name) => CHORDS[name].map((f, i) => (f < 0 ? null : midiAt(6 - i, f)));
/** LED positions for a chord: fretted notes only (open strings have no LED). */
export const chordPairs = (name) => CHORDS[name].flatMap((f, i) => (f > 0 ? [[6 - i, f]] : []));
/** Strings that sound (for the right-hand frame). */
export const chordStrings = (name) => CHORDS[name].flatMap((f, i) => (f >= 0 ? [6 - i] : []));

/** every (string,fret) producing this exact MIDI note */
export function positionsOf(midi, maxFret = 24) {
  const out = [];
  for (let s = 1; s <= 6; s++) { const f = midi - OPEN[s]; if (f >= 0 && f <= maxFret) out.push([s, f]); }
  return out;
}
export function positionsOfPc(pc, maxFret = 12) {
  const out = [];
  for (let s = 1; s <= 6; s++) for (let f = 0; f <= maxFret; f++) if (((OPEN[s] + f) % 12) === pc) out.push([s, f]);
  return out;
}
/** lowest-fret LED-able (fret>=1) position for a note, preferring strings 2..4 */
export function bestPos(midi, maxFret = 12) {
  const c = positionsOf(midi, maxFret).filter(([, f]) => f >= 1);
  c.sort((a, b) => a[1] - b[1] || Math.abs(a[0] - 3) - Math.abs(b[0] - 3));
  return c[0] || null;
}
export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const MINOR_PENT = [0, 3, 5, 7, 10];
export function scalePositions(rootPc, intervals, lo, hi) {
  const set = new Set(intervals.map((i) => (rootPc + i) % 12));
  const out = [];
  for (let s = 1; s <= 6; s++) for (let f = Math.max(lo, 1); f <= hi; f++) if (set.has((OPEN[s] + f) % 12)) out.push([s, f]);
  return out;
}

/** Autocorrelation pitch detection with parabolic interpolation. buf: Float32Array. */
export function detectPitch(buf, sr, minHz = 70, maxHz = 1100) {
  const n = buf.length; let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n); if (rms < 0.01) return null;
  const lo = Math.floor(sr / maxHz), hi = Math.min(Math.floor(sr / minHz), n >> 1);
  const c = new Float32Array(hi + 2); let c0 = 0;
  for (let i = 0; i < n - hi; i++) c0 += buf[i] * buf[i];
  for (let lag = lo - 1; lag <= hi + 1; lag++) {
    let s = 0; for (let i = 0; i < n - hi; i++) s += buf[i] * buf[i + lag]; c[lag] = s;
  }
  // first strong local maximum (avoids octave-down errors)
  let best = -1, bv = 0;
  for (let lag = lo; lag <= hi; lag++) if (c[lag] > bv) { bv = c[lag]; best = lag; }
  if (best < 0 || bv / c0 < 0.5) return null;
  for (let lag = lo; lag <= hi; lag++) if (c[lag] > c[lag - 1] && c[lag] >= c[lag + 1] && c[lag] > 0.9 * bv) { best = lag; break; }
  const a = c[best - 1], b = c[best], d = c[best + 1], den = a - 2 * b + d;
  const shift = den ? (0.5 * (a - d)) / den : 0;
  return { freq: sr / (best + shift), clarity: bv / c0 };
}
export function freqToNote(freq) {
  const x = 69 + 12 * Math.log2(freq / 440), midi = Math.round(x);
  return { midi, cents: Math.round((x - midi) * 100) };
}

/** minimal plucked-string-ish synth */
export class Synth {
  constructor() { this.ctx = null; }
  _init() { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); }
  note(midi, dur = 0.8, vol = 0.25) {
    this._init(); const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = midiToFreq(midi);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
}

// ---------------------------------------------------------------- chord detection
/** in-place radix-2 FFT on Float64Arrays (length must be a power of two) */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
export const CHORD_TYPES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 2, 4, 7] };
export const chordLabel = (root, type) => pcName(root) + type;
const TEMPLATES = [];
for (let r = 0; r < 12; r++) for (const [type, iv] of Object.entries(CHORD_TYPES)) {
  const v = new Float64Array(12); iv.forEach((x, i) => { v[(r + x) % 12] = i === 0 ? 1.15 : 1; });
  TEMPLATES.push({ root: r, type, name: chordLabel(r, type), v });
}
/** buf: Float32Array time-domain (>= 8192 recommended). Returns {name,root,type,score,margin,chroma,bass} | null */
export function detectChord(buf, sr) {
  let n = 1; while (n * 2 <= buf.length) n *= 2;
  const re = new Float64Array(n), im = new Float64Array(n); let rms = 0;
  for (let i = 0; i < n; i++) { const x = buf[buf.length - n + i]; rms += x * x; re[i] = x * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1))); }
  if (Math.sqrt(rms / n) < 0.01) return null;
  fft(re, im);
  const mag = new Float64Array(n >> 1); for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i]);
  const chroma = new Float64Array(12); let bass = null, bassMag = 0, maxMag = 0;
  const lo = Math.ceil(70 * n / sr), hi = Math.floor(1400 * n / sr);
  for (let i = lo; i <= hi; i++) if (mag[i] > maxMag) maxMag = mag[i];
  for (let i = lo + 1; i < hi; i++) {
    if (!(mag[i] > mag[i - 1] && mag[i] >= mag[i + 1]) || mag[i] < maxMag * 0.04) continue;
    const a = mag[i - 1], b = mag[i], d = mag[i + 1], den = a - 2 * b + d, sh = den ? 0.5 * (a - d) / den : 0;
    const f = (i + sh) * sr / n, x = 69 + 12 * Math.log2(f / 440), m = Math.round(x);
    if (Math.abs(x - m) > 0.45) continue;
    chroma[((m % 12) + 12) % 12] += b;
    if (f < 330 && b > bassMag * 1.0 && b > maxMag * 0.25 && (bass === null || f < bass.f * 1.02)) { bass = { f, pc: ((m % 12) + 12) % 12 }; bassMag = b; }
  }
  let cn = 0; for (const c of chroma) cn += c * c; cn = Math.sqrt(cn); if (cn === 0) return null;
  const scored = TEMPLATES.map((t) => {
    let dot = 0, tn = 0; for (let i = 0; i < 12; i++) { dot += chroma[i] * t.v[i]; tn += t.v[i] * t.v[i]; }
    let s = dot / (cn * Math.sqrt(tn)); if (bass && bass.pc === t.root) s *= 1.06;
    return { ...t, score: s };
  }).sort((a, b) => b.score - a.score);
  return { name: scored[0].name, root: scored[0].root, type: scored[0].type, score: scored[0].score, margin: scored[0].score - scored[1].score, chroma, bass: bass && bass.pc };
}
/** pitch-class set of a chord name from CHORD_TYPES, e.g. 'Am7' */
export function pcsOf(root, type) { return new Set(CHORD_TYPES[type].map((x) => (root + x) % 12)); }
