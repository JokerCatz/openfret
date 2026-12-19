# openfret

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

**Open, vendor-app-free Bluetooth control for Poputar / Populele smart fretboards.**
Runs as a static web page (Web Bluetooth) — no install, no account, nothing leaves your device.

### ▶ Try it: <https://jokercatz.github.io/openfret/>

## Supported devices

| Device | Status | Notes |
|---|---|---|
| **Poputar smart guitar T2** | ✅ Verified on hardware | 6 strings × 16 frets, monochrome yellow-green LEDs. Fret bitmap (`F1`) and the four built-in effects confirmed. |
| Other Poputar models (e.g. T1) | ❔ Untested | Same protocol expected. Please report your results. |
| **Populele** smart ukulele | ❔ Untested | Same GATT service; the 4-string layout is not mapped yet. |
| BLE-MIDI keyboards (No1 / No2) | ❌ Not supported | Different channel (standard BLE-MIDI); not analysed. |

## Supported platforms (the static page)

| Platform | Status |
|---|---|
| Chrome / Edge on Android, Windows, macOS, Linux | ✅ Web Bluetooth |
| iPhone / iPad | ✅ via the [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055) browser (Safari has no Web Bluetooth) |
| Safari, Firefox | ⚠️ No Bluetooth — demos and microphone still run as an on-screen simulation |

The page is hosted on GitHub Pages (`docs/`), is **English / 繁體中文 / 简体中文** (auto-detected, switchable), and works offline-first once loaded.

## What you can do
- Light any LED on the 6 × 16 fretboard; send right-hand strum frames; trigger the four built-in effects (breathing, merry-go-round A/B, spectrum flicker); send raw hex packets.
- **Demos**: chord progression, Ode to Joy, scales, pentatonic box, scan line, starfield, scrolling text, Conway's Game of Life — the fretboard is a 6 × 16 LED matrix.
- **Microphone** (runs locally): find a note on the fretboard, tuner, chord detection, chord practice.
- No hardware? Everything is mirrored on an on-screen fretboard.

## Repository
- `docs/` — the static page (HTML + ES modules, no build step) and `i18n/*.json` translations.
- `src/poputar_protocol.py` — Python reference implementation of the packets.
- `notes/PROTOCOL-NOTES.md` — protocol facts, device discovery, method ([繁中](notes/PROTOCOL-NOTES.zh-TW.md) · [简中](notes/PROTOCOL-NOTES.zh-CN.md)).
- `tests/` — unit tests, JS/Python parity, music/chord tests, i18n consistency, and a headless-Chrome page test with a fake guitar.
- `scripts/make_zh_cn.py` — generates Simplified Chinese from the Traditional sources.

```sh
python3 tests/test_protocol.py   # or run the functions in it
node tests/test_parity.mjs && node tests/test_music.mjs && node tests/test_chord.mjs && node tests/test_i18n.mjs
```

## Contributing
Reports from other models are the most valuable thing: advertised Bluetooth name, which string is which, what `F2/F3/F5` look like. Translations are one JSON file in `docs/i18n/` (add the language to `LANGS` in `docs/i18n.js`).

## Scope & disclaimer
For keeping hardware you own usable after the vendor app stops being updated (interoperability). Not affiliated with the vendor.
**No** vendor APK, decompiled source or assets are included — only protocol facts and original code.
Only LED control over the `FFA0` GATT service is covered; the vendor's lessons, accounts and cloud features are out of scope.
