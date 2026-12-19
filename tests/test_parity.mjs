// JS vs Python parity: both must produce identical bytes for the same inputs.
import * as O from '../docs/openfret.js';
import { execFileSync } from 'node:child_process';
const hex = (u) => [...u].map((x) => x.toString(16).padStart(2, '0')).join('');
const cases = [
  ['left', [[1,1]]], ['left', [[6,8],[6,9],[3,0],[2,24],[4,7]]], ['striking', [[6,0],[5,0],[1,12]]],
  ['right', [[1,6], 1000, 2]], ['right', [[3], 0, 0]], ['right', [[1,2,3,4,5,6], 12345, 0]],
  ['breath'], ['merry', 3], ['clear'], ['spectrum'],
];
const py = (c) => execFileSync('python3', ['-I', '-c', `
import sys,json; sys.path.insert(0,'src'); import poputar_protocol as p
c=json.loads(sys.argv[1]); k=c[0]
if k=='left': r=p.left([f"{s}:{f}" for s,f in c[1]])
elif k=='striking': r=p.striking([f"{s}:{f}" for s,f in c[1]])
elif k=='right': r=p.right(c[1][0], c[1][1], c[1][2])
elif k=='breath': r=p.breathing()
elif k=='merry': r=p.merry_go_round(c[1])
elif k=='spectrum': r=p.spectrum()
else: r=p.clear_all()
print(r.hex())`, JSON.stringify(c)], { encoding: 'utf8' }).trim();
const js = (c) => { const [k, a] = c; return hex({
  left: () => O.left(a), striking: () => O.striking(a), right: () => O.right(...a),
  breath: () => O.breathing(), spectrum: () => O.spectrum(), merry: () => O.merryGoRound(a), clear: () => O.clearAll() }[k]()); };
let bad = 0;
for (const c of cases) { const a = js(c), b = py(c); if (a !== b) { bad++; console.log('MISMATCH', JSON.stringify(c), a, b); } }
console.log(bad ? 'FAIL' : `parity ok (${cases.length} cases)`); process.exit(bad ? 1 : 0);
