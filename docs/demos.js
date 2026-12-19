// Demos. Each run(ctx) is an async function; ctx supplies light/strum/etc. and an AbortSignal.
import * as M from './music.js';
import { t } from './i18n.js';

// 3x5 pixel font (rows top->bottom, '#' = on)
const F = {
  A:'.#.|#.#|###|#.#|#.#',B:'##.|#.#|##.|#.#|##.',C:'.##|#..|#..|#..|.##',D:'##.|#.#|#.#|#.#|##.',E:'###|#..|##.|#..|###',
  F:'###|#..|##.|#..|#..',G:'.##|#..|#.#|#.#|.##',H:'#.#|#.#|###|#.#|#.#',I:'###|.#.|.#.|.#.|###',J:'..#|..#|..#|#.#|.#.',
  K:'#.#|#.#|##.|#.#|#.#',L:'#..|#..|#..|#..|###',M:'#.#|###|###|#.#|#.#',N:'##.|#.#|#.#|#.#|#.#',O:'.#.|#.#|#.#|#.#|.#.',
  P:'##.|#.#|##.|#..|#..',Q:'.#.|#.#|#.#|##.|.##',R:'##.|#.#|##.|#.#|#.#',S:'.##|#..|.#.|..#|##.',T:'###|.#.|.#.|.#.|.#.',
  U:'#.#|#.#|#.#|#.#|###',V:'#.#|#.#|#.#|#.#|.#.',W:'#.#|#.#|###|###|#.#',X:'#.#|#.#|.#.|#.#|#.#',Y:'#.#|#.#|.#.|.#.|.#.',
  Z:'###|..#|.#.|#..|###',0:'###|#.#|#.#|#.#|###',1:'.#.|##.|.#.|.#.|###',2:'##.|..#|.#.|#..|###',3:'##.|..#|.##|..#|##.',
  4:'#.#|#.#|###|..#|..#',5:'###|#..|##.|..#|##.',6:'.##|#..|###|#.#|###',7:'###|..#|.#.|.#.|.#.',8:'###|#.#|###|#.#|###',
  9:'###|#.#|###|..#|##.',' ':'...|...|...|...|...','-':'...|...|###|...|...','!':'.#.|.#.|.#.|...|.#.',
};
/** text -> columns; each column is 5 booleans (top->bottom) */
export function textColumns(text) {
  const cols = [];
  for (const ch of text.toUpperCase()) {
    const g = (F[ch] || F[' ']).split('|');
    for (let x = 0; x < 3; x++) cols.push(g.map((r) => r[x] === '#'));
    cols.push([false, false, false, false, false]);
  }
  return cols;
}

const sleep = (ms, sig) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  sig.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('stop', 'AbortError')); }, { once: true });
});
const all6 = [1, 2, 3, 4, 5, 6];

export const DEMOS = [
  { id: 'chords',
    async run(c) {
      for (let round = 0; round < 3; round++) for (const name of ['C', 'G', 'Am', 'F']) {
        c.say(name); c.light(M.chordPairs(name)); c.strum(M.chordStrings(name), 400); c.chord(name);
        await sleep(2000, c.signal);
      }
    } },
  { id: 'ode',
    async run(c) {
      const seq = [64,64,65,67,67,65,64,62,60,60,62,64,64,62,62, 64,64,65,67,67,65,64,62,60,60,62,64,62,60,60];
      const len = [1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2, 1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2];
      for (let i = 0; i < seq.length; i++) {
        const p = M.bestPos(seq[i], c.frets); c.say(M.noteName(seq[i]));
        if (p) c.light([p]); c.note(seq[i]); await sleep(len[i] * 420, c.signal);
      }
    } },
  { id: 'scale',
    async run(c) {
      const up = [60,62,64,65,67,69,71,72]; const seq = [...up, ...up.slice(0, -1).reverse()];
      for (let r = 0; r < 2; r++) for (const m of seq) {
        const p = M.bestPos(m, c.frets); c.say(M.noteName(m)); if (p) c.light([p]); c.note(m, .5); await sleep(300, c.signal);
      }
    } },
  { id: 'pent',
    async run(c) {
      const pos = M.scalePositions(9, M.MINOR_PENT, 5, 8); c.say('Am pent'); c.light(pos); await sleep(1800, c.signal);
      const order = [...pos].sort((a, b) => M.midiAt(...a) - M.midiAt(...b));
      for (const p of [...order, ...order.slice(0, -1).reverse()]) { c.light([p]); c.note(M.midiAt(...p), .4); await sleep(260, c.signal); }
      c.light(pos);
    } },
  { id: 'sweep',
    async run(c) {
      for (let r = 0; r < 4; r++) {
        for (let f = 1; f <= c.frets; f++) { c.light(all6.map((s) => [s, f])); await sleep(70, c.signal); }
        for (let f = c.frets; f >= 1; f--) { c.light(all6.map((s) => [s, f])); await sleep(70, c.signal); }
      }
    } },
  { id: 'sparkle',
    async run(c) {
      const on = new Map();
      for (let i = 0; i < 160; i++) {
        const s = 1 + Math.floor(Math.random() * 6), f = 1 + Math.floor(Math.random() * c.frets); on.set(s * 100 + f, [s, f]);
        if (on.size > 10) on.delete(on.keys().next().value);
        c.light([...on.values()]); await sleep(110, c.signal);
      }
    } },
  { id: 'text',
    async run(c) {
      const cols = textColumns(c.text()); const W = c.frets;
      for (let x = -W; x < cols.length + 1; x++) {
        const pairs = [];
        for (let f = 0; f < W; f++) { const col = cols[x + f]; if (col) col.forEach((v, y) => v && pairs.push([c.flip() ? 6 - y : y + 1, f + 1])); }
        c.light(pairs); await sleep(140, c.signal);
      }
    } },
  { id: 'life',
    async run(c) {
      const W = c.frets, H = 6; const seed = () => Array.from({ length: H }, () => Array.from({ length: W }, () => Math.random() < .35));
      let g = seed();
      for (let gen = 0; gen < 120; gen++) {
        const pairs = []; g.forEach((r, y) => r.forEach((v, x) => v && pairs.push([y + 1, x + 1]))); c.light(pairs);
        const n = (y, x) => { let k = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dy || dx) k += g[(y + dy + H) % H][(x + dx + W) % W] ? 1 : 0; return k; };
        const next = g.map((r, y) => r.map((v, x) => { const k = n(y, x); return v ? k === 2 || k === 3 : k === 3; }));
        g = next.flat().filter(Boolean).length < 3 ? seed() : next;
        await sleep(260, c.signal);
      }
    } },
  { id: 'builtin',
    async run(c) { c.say(t('say.breathing')); c.raw('breathing'); await sleep(4000, c.signal); c.say(t('say.merryA')); c.raw('merry2'); await sleep(4000, c.signal); c.say(t('say.merryB')); c.raw('merry3'); await sleep(4000, c.signal); c.say(t('say.spectrum')); c.raw('spectrum'); await sleep(4000, c.signal); } },
];
