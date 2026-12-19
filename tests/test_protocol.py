import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent.parent / "src"))
import poputar_protocol as p

def test_left_cells():
    assert p.left(["1:1"])[16] == 0x80          # string1 block=15, fret1 -> byte16 bit7
    assert p.left(["6:8"])[1] == 0x01           # fret8 -> same byte as fret1..7, bit0
    b = p.left(["6:9"]); assert b[2] == 0x80 and b[1] == 0
    assert p.left(["3:0"]) == bytes([0xF1] + [0]*18)   # open string skipped
    assert len(p.left([])) == 19
def test_right():
    assert p.right([1, 6], beat=1000, capo=2) == bytes([0xF2, 0x84, 2, 0x14, 0, 0, 0, 50])
    assert p.right([1], beat=0)[0] == 0xF3
def test_misc():
    assert p.breathing()[:2] == b"\xf4\x01" and p.custom(1) is None and len(p.custom(2)) == 19
    assert p.parse_notify(bytes([0x6F, 0, 0, 0x01, 0x02])) == {"battery": 258}
    assert p.striking(["6:0"])[0] == 0xF6  # original quirk: fret 0 on string 6 corrupts the header byte
    assert p.striking(["5:0"])[3] == 0x01

def test_beat_and_clear():
    assert p.beat_ms(1.0) == 1000 and p.right([2], beat=p.beat_ms(0.5))[7] == 25
    assert p.clear_all() == p.left([]) == p.custom(2)


if __name__ == "__main__":
    n = 0
    for name, fn in sorted(globals().items()):
        if name.startswith("test_") and callable(fn):
            fn(); n += 1
    print(f"python tests ok ({n})")
