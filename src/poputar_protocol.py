"""Poputar / Populele BLE packet builders (reverse-engineered from 音乐CP 6.6.35,
libvalidmanager.so  BLEProcess::Get*Data).  Pure functions, no BLE I/O.

GATT: service 0000FFA0, write 0000DC86 (app->guitar), notify 0000FFA3 (guitar->app).
Strings are 1..6, frets 0..24 (inputs outside this range are rejected; the original
code does not check and would write out of its 19-byte buffer / wrong cells).
"""
SERVICE_UUID = "0000FFA0-0000-1000-8000-00805F9B34FB"
WRITE_UUID = "0000DC86-0000-1000-8000-00805F9B34FB"
NOTIFY_UUID = "0000FFA3-0000-1000-8000-00805F9B34FB"


def _fret_cell(string: int, fret: int):
    """Byte index and bit mask for (string, fret>=1) in the 19-byte Left/Striking frame."""
    idx = (6 - string) * 3 + fret // 8 + (1 if fret % 8 >= 1 else 0)
    r = fret % 8
    mask = 1 if r == 0 else 1 << (8 - r)
    return idx, mask


def _parse(pairs):
    for p in pairs:
        s, f = p.split(":")
        s, f = int(s), int(f)
        if not (1 <= s <= 6 and 0 <= f <= 24):
            raise ValueError(f"string/fret out of range: {p}")
        yield s, f


def left(pairs) -> bytes:
    """Fret LEDs. pairs: ["string:fret", ...]; fret 0 (open) is skipped."""
    b = bytearray(19); b[0] = 0xF1
    for s, f in _parse(pairs):
        if f == 0:
            continue
        i, m = _fret_cell(s, f); b[i] = (b[i] + m) & 0xFF
    return bytes(b)


def striking(pairs) -> bytes:
    """Same layout as left() but header F5 and fret 0 is NOT skipped (original quirk)."""
    b = bytearray(19); b[0] = 0xF5
    for s, f in _parse(pairs):
        i, m = _fret_cell(s, f); b[i] = (b[i] + m) & 0xFF
    return bytes(b)


def beat_ms(seconds: float) -> int:
    """C# side: (int)(beatlength_seconds * 1000), saturating; native then sends ms//20."""
    return max(0, min(int(seconds * 1000), 2**31 - 1))


def right(strings, beat: int = 0, capo: int = 0) -> bytes:
    """Right hand / strum. strings: iterable of ints 1..6. beat: milliseconds (use beat_ms()).
    Byte 7 = beat//20 (units of 20 ms; the app itself always passes capo=0 here)."""
    b = bytearray(8)
    b[0] = 0xF3 if beat == 0 else 0xF2
    for s in strings:
        if not 1 <= s <= 6:
            raise ValueError(s)
        b[1] = (b[1] + (1 << (s + 1))) & 0xFF
    b[2] = capo & 0xFF
    b[3] = 0x14
    b[7] = 0 if beat == 0 else (beat // 10) // 2 & 0xFF
    return bytes(b)


def breathing() -> bytes:
    return bytes([0xF4, 0x01, 0, 0, 0, 0, 0, 0])


def merry_go_round(variant: int = 2) -> bytes:
    """variant 2 or 3 (the app picks randomly)."""
    return bytes([0xF4, variant, 0, 0, 0, 0, 0, 0])


def spectrum() -> bytes:
    """F4 04: fake spectrum / equalizer flicker (found by testing on hardware)."""
    return bytes([0xF4, 4, 0, 0, 0, 0, 0, 0])


def clear_all() -> bytes:
    """Custom(2) == F1 + 18 zero bytes == left([]): all fret LEDs off (app sends it on end/pause/tuner)."""
    return bytes([0xF1] + [0] * 18)


def custom(flag: int):
    return bytes([0xF1] + [0] * 18) if flag == 2 else None


def parse_notify(data: bytes):
    """guitar->app. Only the battery report is known: b[0]==0x6F, value=(b[3]<<8)|b[4]."""
    if len(data) >= 5 and data[0] == 0x6F:
        return {"battery": (data[3] << 8) | data[4]}
    return None
