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
