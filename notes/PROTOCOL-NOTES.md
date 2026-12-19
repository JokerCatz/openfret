# openfret — protocol notes

[English](PROTOCOL-NOTES.md) · [繁體中文](PROTOCOL-NOTES.zh-TW.md) · [简体中文](PROTOCOL-NOTES.zh-CN.md)

How the Poputar / Populele smart fretboards talk over Bluetooth Low Energy, as far as we know it.
Derived by static analysis of the vendor's Android app (v6.6.35) for interoperability with devices the author owns,
then checked on real hardware (Poputar T2). No vendor binaries, decompiled code or assets are in this repository.

## 1. Device discovery
The vendor app scans with an **exact, case-sensitive name match** (FastBle `setDeviceName(fuzzy=false, …)`).

| Class | Advertised name / service | Notes |
|---|---|---|
| Poputar guitar | name == `poputar` | GATT service `FFA0` |
| Populele ukulele | name == `populele` | same `FFA0` GATT service |
| Keyboards (No1 / No2), other BLE-MIDI | service `03B80E5A-EDE8-4B33-A751-6CE34EC4C700` | standard BLE-MIDI, handled through the Android MIDI API; **not analysed here** |

## 2. GATT
| Role | UUID |
|---|---|
| Service | `0000FFA0-0000-1000-8000-00805F9B34FB` |
| Write (host → instrument) | `0000DC86-0000-1000-8000-00805F9B34FB` |
| Notify (instrument → host) | `0000FFA3-0000-1000-8000-00805F9B34FB` |

After connecting the app enables notifications on `FFA3` and never polls. The only notification it handles is the battery report:
`b[0] == 0x6F` → value = `(b[3] << 8) | b[4]` (unit not determined). The instrument has **no sensors reporting back**;
the vendor app judges playing with the phone microphone and then lights LEDs as feedback.

## 3. Packets (write to `DC86`)
Byte 0 is the command. Strings are numbered 1–6, **string 1 = the high-pitch side** (confirmed on hardware). Frets 1–24 are addressable; the T2 has 16.

| Command | Length | Layout |
|---|---|---|
| `F1` fret LEDs | 19 | `F1` + 18 bytes. Each string owns 3 bytes starting at `(6 − s) × 3 + 1`; fret `f` lives in byte `(6 − s) × 3 + ceil(f / 8)`, mask `f % 8 == 0 ? 0x01 : 1 << (8 − f % 8)` (fret 1 = `0x80` … fret 7 = `0x02`, fret 8 = `0x01`). Bits are added; fret 0 is skipped. All zero = all off. |
| `F5` feedback | 19 | Same layout as `F1`. The app lights it for the note it heard. Quirk kept as is: fret 0 is *not* skipped, so string 6 / fret 0 adds `0x01` to the header. No visible difference from `F1` was observed. |
| `F2` / `F3` right hand | 8 | `[F3 if beat == 0 else F2] [stringMask] [capo] 14 00 00 00 [beat / 20]`. `stringMask += 1 << (s + 1)` per string (string 1 = `0x04` … string 6 = `0x80`). `beat` is in ms (app: `(int)(seconds × 1000)`), stored in 20 ms units, max 255. The app always sends capo = 0. No visible effect was observed on the T2 when changing bytes 3–6. |
| `F4 01` | 8 | Breathing. |
| `F4 02` / `F4 03` | 8 | Merry-go-round (the app picks randomly). |
| `F4 04` | 8 | Fake spectrum / equaliser flicker. Found by testing on hardware; not seen in the app's code path. |
| `F4 00`, `F4 05…` | 8 | Nothing visible. |

The LEDs are **monochrome yellow-green, on/off only** — no brightness or colour control exists in the protocol or on the T2.
Fret LEDs are laid out 6 strings × 16 frets, so the fretboard works as a 6 × 16 pixel matrix.

## 4. What the vendor app does with it
- `BLEProcess::GetLeftData / GetRightData / GetStrikingData / GetBreathing / GetMerryGoRound / GetCustomData` (native library) build the packets above; the Java layer only forwards the bytes.
- `SendCustomData(2)` = `F1` + 18 zeros = clear. Sent when a game ends, pauses, or in the tuner.
- `StrikingManager::onData(float*)` analyses microphone audio; the detected string/fret is shown with `F5`.
- Left-hand strings in game mode are built as `"string:fret"` and the C# side adds the capo to the fret number (inferred).

## 5. Status of this repository
| Item | State |
|---|---|
| Poputar T2: `F1` bitmap, `F4 01–04` | verified on hardware |
| `F2` / `F3`, `F5` | sent fine, no visible difference reported |
| Other Poputar models (T1…), Populele | untested |
| BLE-MIDI keyboards, firmware update protocols | not analysed |
| Microphone chord detection | tested on synthetic audio only |

## 6. Method (for reproducing)
1. Pull the APK from your own device. Unpack with `unzip`; decompile the dex with jadx → the Java side (`com.gt.poputar.helper.BLEHelper`) gives device names and the three UUIDs.
2. The game is Unity IL2CPP (metadata version 39). Cpp2IL recovers class/method names and RVAs of the C# side.
3. The packet builders are in a native library (`libvalidmanager.so`) that still has symbols; it is unoptimised ARM64, readable with `objdump -d`.
4. Cross-check by writing the same bytes from a browser (`docs/`) to the real instrument.
