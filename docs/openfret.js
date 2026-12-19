// openfret — protocol + Web Bluetooth layer. No dependencies.
// Packet formats reverse-engineered from the vendor app's native library for interoperability
// with the author's own device; see notes/PROTOCOL-NOTES.md.
export const UUID = {
  service: '0000ffa0-0000-1000-8000-00805f9b34fb',
  write:   '0000dc86-0000-1000-8000-00805f9b34fb',
  notify:  '0000ffa3-0000-1000-8000-00805f9b34fb',
  midi:    '03b80e5a-ede8-4b33-a751-6ce34ec4c700',
};

function cell(string, fret) {
  const idx = (6 - string) * 3 + Math.floor(fret / 8) + (fret % 8 >= 1 ? 1 : 0);
  const r = fret % 8;
  return [idx, r === 0 ? 1 : 1 << (8 - r)];
}
function check(s, f) {
  if (!(Number.isInteger(s) && s >= 1 && s <= 6 && Number.isInteger(f) && f >= 0 && f <= 24))
    throw new RangeError(`string/fret out of range: ${s}:${f}`);
}
function grid(header, pairs, skipOpen) {
  const b = new Uint8Array(19); b[0] = header;
  for (const [s, f] of pairs) {
    check(s, f);
    if (skipOpen && f === 0) continue;
    const [i, m] = cell(s, f); b[i] = (b[i] + m) & 0xff;
  }
  return b;
}
/** pairs: [[string, fret], ...]  string 1..6, fret 0..24 (0 = open, skipped) */
export const left = (pairs) => grid(0xF1, pairs, true);
/** feedback frame (vendor app lights it for the note it heard you play). Quirk kept: fret 0 is not skipped. */
export const striking = (pairs) => grid(0xF5, pairs, false);
export const clearAll = () => left([]);
export const beatMs = (sec) => Math.max(0, Math.min(Math.trunc(sec * 1000), 2147483647));
/** strings: [1..6]; beat in ms (0 = F3 frame); byte7 = beat/20 ms. */
export function right(strings, beat = 0, capo = 0) {
  const b = new Uint8Array(8);
  b[0] = beat === 0 ? 0xF3 : 0xF2;
  for (const s of strings) { check(s, 0); b[1] = (b[1] + (1 << (s + 1))) & 0xff; }
  b[2] = capo & 0xff; b[3] = 0x14;
  b[7] = beat === 0 ? 0 : (Math.trunc(Math.trunc(beat / 10) / 2)) & 0xff;
  return b;
}
export const breathing = () => Uint8Array.of(0xF4, 1, 0, 0, 0, 0, 0, 0);
export const merryGoRound = (v = 2) => Uint8Array.of(0xF4, v, 0, 0, 0, 0, 0, 0);
/** F4 04: fake spectrum / equalizer flicker (found by testing on hardware; not used by the vendor app code path we read) */
export const spectrum = () => Uint8Array.of(0xF4, 4, 0, 0, 0, 0, 0, 0);
export function parseNotify(d) {
  return d.length >= 5 && d[0] === 0x6F ? { battery: (d[3] << 8) | d[4] } : null;
}
export const hex = (u8) => [...u8].map((x) => x.toString(16).padStart(2, '0')).join(' ');

/** Web Bluetooth session. Needs HTTPS + a user gesture. */
export class Device extends EventTarget {
  async connect({ showAll = false } = {}) {
    const opts = showAll
      ? { acceptAllDevices: true, optionalServices: [UUID.service] }
      : { filters: [{ name: 'poputar' }, { name: 'populele' }], optionalServices: [UUID.service] };
    this.dev = await navigator.bluetooth.requestDevice(opts);
    this.dev.addEventListener('gattserverdisconnected', () => this.dispatchEvent(new Event('disconnect')));
    const server = await this.dev.gatt.connect();
    const svc = await server.getPrimaryService(UUID.service);
    this.wr = await svc.getCharacteristic(UUID.write);
    try {
      const nf = await svc.getCharacteristic(UUID.notify);
      nf.addEventListener('characteristicvaluechanged', (e) => {
        const d = new Uint8Array(e.target.value.buffer);
        this.dispatchEvent(new CustomEvent('notify', { detail: { raw: d, parsed: parseNotify(d) } }));
      });
      await nf.startNotifications();
    } catch (e) { this.dispatchEvent(new CustomEvent('warn', { detail: 'notify: ' + e.message })); }
    return this.dev.name;
  }
  async send(u8) {
    if (!this.wr) throw new Error('not connected');
    if (this.wr.properties.write) await this.wr.writeValueWithResponse(u8);
    else await this.wr.writeValueWithoutResponse(u8);
  }
  disconnect() { this.dev?.gatt?.disconnect(); }
}

/** Inverse of left()/striking(): bytes -> [[string,fret],...] (fret>=1). Used by the on-screen simulator. */
export function decodeGrid(b) {
  const out = [];
  if (b.length !== 19) return out;
  for (let s = 1; s <= 6; s++) for (let f = 1; f <= 24; f++) {
    const [i, m] = cell(s, f); if (b[i] & m) out.push([s, f]);
  }
  return out;
}
