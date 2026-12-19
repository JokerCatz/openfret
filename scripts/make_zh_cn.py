#!/usr/bin/env python3
"""Generate Simplified Chinese files from the Traditional Chinese sources with OpenCC (tw2sp).
   pip install opencc-python-reimplemented
   python3 scripts/make_zh_cn.py
Sources of truth: docs/i18n/zh-TW.json, README.zh-TW.md, notes/PROTOCOL-NOTES.zh-TW.md
Hand-fix anything wrong via the OVERRIDES table below (applied after conversion)."""
import json, pathlib, re
from opencc import OpenCC
root = pathlib.Path(__file__).resolve().parent.parent
cc = OpenCC('tw2sp')
OVERRIDES = {            # applied after OpenCC; TW 列=row / 欄=column, CN 行=row / 列=column
    "列＝弦 1~6": "行＝弦 1~6", "栏＝格": "列＝格",
    "6 条弦＝6 列，格＝栏": "6 条弦＝6 行，格＝列",
    "控制接口": "控制界面", "协定": "协议", "數據包": "数据包", "封包": "数据包",
    "回报": "反馈", "原始数据包": "原始数据包", "刷一个和弦": "扫一个和弦", "和弦侦测": "和弦检测", "仿真": "模拟", "侦测": "检测",
}
def conv(s):
    s = cc.convert(s)
    for a, b in OVERRIDES.items(): s = s.replace(a, b)
    return s
src = json.loads((root / 'docs/i18n/zh-TW.json').read_text(encoding='utf8'))
out = {k: conv(v) for k, v in src.items()}
(root / 'docs/i18n/zh-CN.json').write_text(json.dumps(out, ensure_ascii=False, indent=0).replace('",\n"', '",\n"') + '\n', encoding='utf8')
for a, b in [('README.zh-TW.md', 'README.zh-CN.md'), ('notes/PROTOCOL-NOTES.zh-TW.md', 'notes/PROTOCOL-NOTES.zh-CN.md')]:
    p = root / a
    if p.exists():
        orig = p.read_text(encoding='utf8')
        t = conv(orig)
        # keep the language-switcher line verbatim (labels must stay in their own script)
        nav = next(l for l in orig.splitlines() if l.startswith('[English]'))
        t = '\n'.join(nav if l.startswith('[English]') or l.startswith('[English](') else l for l in t.splitlines()) + '\n'
        # relative links to the zh-TW siblings that exist in zh-CN form
        t = t.replace('(notes/PROTOCOL-NOTES.zh-TW.md)', '(notes/PROTOCOL-NOTES.zh-CN.md)').replace('`notes/PROTOCOL-NOTES.zh-TW.md`', '`notes/PROTOCOL-NOTES.zh-CN.md`')
        (root / b).write_text(t, encoding='utf8')
print('zh-CN generated')
