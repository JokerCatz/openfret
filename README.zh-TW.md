# openfret

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

**不依賴原廠 app 的 Poputar / Populele 智慧指板開放藍牙控制。**
以靜態網頁（Web Bluetooth）執行——免安裝、免帳號，資料不離開你的裝置。

### ▶ 立即試用：<https://jokercatz.github.io/openfret/>

## 支援的設備

| 設備 | 狀態 | 說明 |
|---|---|---|
| **Poputar 智慧吉他 T2** | ✅ 真機驗證 | 6 弦 × 16 格，單色黃綠 LED。指板點陣（`F1`）與四種內建燈效已確認。 |
| 其他 Poputar 型號（如 T1） | ❔ 未測試 | 預期同協定，歡迎回報結果。 |
| **Populele** 智慧尤克里里 | ❔ 未測試 | 同一組 GATT 服務；4 弦配置尚未對應。 |
| BLE-MIDI 電子琴（No1 / No2） | ❌ 尚未支援 | 走不同通道（標準 BLE-MIDI），還沒分析。 |

## 支援的平台（靜態網頁）

| 平台 | 狀態 |
|---|---|
| Android、Windows、macOS、Linux 的 Chrome／Edge | ✅ Web Bluetooth |
| iPhone／iPad | ✅ 使用 [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055) 瀏覽器（Safari 沒有 Web Bluetooth） |
| Safari、Firefox | ⚠️ 無藍牙——Demo 與麥克風仍可在畫面上模擬 |

網頁託管於 GitHub Pages（`docs/`），支援 **English / 繁體中文 / 简体中文**（自動偵測，可切換）。

## 你可以做什麼
- 點亮 6 × 16 指板上任一顆 LED、送出右手撥弦、觸發四種內建燈效（呼吸、旋轉 A/B、頻譜閃動）、直接送原始十六進位封包。
- **Demo**：和弦進行、歡樂頌、音階、五聲音階、掃描線、星空、跑馬燈文字、康威生命遊戲——指板就是一塊 6 × 16 的 LED 點陣。
- **麥克風**（本機處理）：找音位置、調音器、和弦偵測、和弦練習。
- 沒有硬體也行：所有效果都會在畫面上的指板模擬。

## 倉庫內容
- `docs/` — 靜態網頁（HTML + ES 模組，免建置）與 `i18n/*.json` 翻譯。
- `src/poputar_protocol.py` — 封包的 Python 參考實作。
- `notes/PROTOCOL-NOTES.zh-TW.md` — 協定事實、裝置探索、方法（[English](notes/PROTOCOL-NOTES.md) · [简中](notes/PROTOCOL-NOTES.zh-CN.md)）。
- `tests/` — 單元測試、JS／Python 一致性、音樂／和弦測試、i18n 一致性，以及帶假吉他的無頭 Chrome 整頁測試。
- `scripts/make_zh_cn.py` — 由繁體來源產生簡體中文。

```sh
python3 tests/test_protocol.py   # 或直接執行其中的函式
node tests/test_parity.mjs && node tests/test_music.mjs && node tests/test_chord.mjs && node tests/test_i18n.mjs
```

## 參與貢獻
最有價值的是其他型號的回報：廣播的藍牙名稱、哪條弦是哪條、`F2/F3/F5` 看起來如何。翻譯只需在 `docs/i18n/` 新增一個 JSON（並在 `docs/i18n.js` 的 `LANGS` 加一行）。

## 範圍與聲明
目的是讓你擁有的硬體在原廠 app 停止更新後仍可使用（互通性）。與原廠無關。
**不包含**原廠 APK、反編譯原始碼或資源，只有協定事實與自行撰寫的程式碼。
只涵蓋 `FFA0` GATT 服務上的 LED 控制；原廠的課程、帳號與雲端功能不在範圍內。
