# openfret

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

**不依赖原厂 app 的 Poputar / Populele 智能指板开放蓝牙控制。**
以静态网页（Web Bluetooth）运行——免安装、免帐号，数据不离开你的设备。

### ▶ 立即试用：<https://jokercatz.github.io/openfret/>

## 支持的设备

| 设备 | 状态 | 说明 |
|---|---|---|
| **Poputar 智能吉他 T2** | ✅ 真机验证 | 6 弦 × 16 格，单色黄绿 LED。指板点阵（`F1`）与四种内置灯效已确认。 |
| 其他 Poputar 型号（如 T1） | ❔ 未测试 | 预期同协议，欢迎反馈结果。 |
| **Populele** 智能尤克里里 | ❔ 未测试 | 同一组 GATT 服务；4 弦配置尚未对应。 |
| BLE-MIDI 电子琴（No1 / No2） | ❌ 尚未支持 | 走不同信道（标准 BLE-MIDI），还没分析。 |

## 支持的平台（静态网页）

| 平台 | 状态 |
|---|---|
| Android、Windows、macOS、Linux 的 Chrome／Edge | ✅ Web Bluetooth |
| iPhone／iPad | ✅ 使用 [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055) 浏览器（Safari 没有 Web Bluetooth） |
| Safari、Firefox | ⚠️ 无蓝牙——Demo 与麦克风仍可在画面上模拟 |

网页托管于 GitHub Pages（`docs/`），支持 **English / 繁体中文 / 简体中文**（自动检测，可切换）。

## 你可以做什么
- 点亮 6 × 16 指板上任一颗 LED、送出右手拨弦、触发四种内置灯效（呼吸、旋转 A/B、频谱闪动）、直接送原始十六进位数据包。
- **Demo**：和弦进行、欢乐颂、音阶、五声音阶、扫描线、星空、跑马灯文本、康威生命游戏——指板就是一块 6 × 16 的 LED 点阵。
- **麦克风**（本机处理）：找音位置、调音器、和弦检测、和弦练习。
- 没有硬件也行：所有效果都会在画面上的指板模拟。

## 仓库内容
- `docs/` — 静态网页（HTML + ES 模块，免建置）与 `i18n/*.json` 翻译。
- `src/poputar_protocol.py` — 数据包的 Python 参考实作。
- `notes/PROTOCOL-NOTES.zh-CN.md` — 协议事实、设备探索、方法（[English](notes/PROTOCOL-NOTES.md) · [简中](notes/PROTOCOL-NOTES.zh-CN.md)）。
- `tests/` — 单元测试、JS／Python 一致性、音乐／和弦测试、i18n 一致性，以及带假吉他的无头 Chrome 整页测试。
- `scripts/make_zh_cn.py` — 由繁体来源产生简体中文。

```sh
python3 tests/test_protocol.py   # 或直接运行其中的函数
node tests/test_parity.mjs && node tests/test_music.mjs && node tests/test_chord.mjs && node tests/test_i18n.mjs
```

## 参与贡献
最有价值的是其他型号的反馈：广播的蓝牙名称、哪条弦是哪条、`F2/F3/F5` 看起来如何。翻译只需在 `docs/i18n/` 添加一个 JSON（并在 `docs/i18n.js` 的 `LANGS` 加一行）。

## 范围与声明
目的是让你拥有的硬件在原厂 app 停止更新后仍可使用（互通性）。与原厂无关。
**不包含**原厂 APK、反编译原代码或资源，只有协议事实与自行撰写的代码。
只涵盖 `FFA0` GATT 服务上的 LED 控制；原厂的课程、帐号与云端功能不在范围内。
