# openfret

Open, vendor-app-free control of Poputar / Populele smart fretboards over BLE.
開放的智慧指板（Poputar 吉他 / Populele 尤克里里）藍牙控制，不依賴原廠 app。

**Web 版（Web Bluetooth）**：<https://jokercatz.github.io/openfret/> — Android / 桌面 Chrome、Edge；iPhone 請用 Bluefy。

## 內容
- `docs/` — 靜態網頁（GitHub Pages）：指板 LED 控制、8 個 demo（和弦進行、歡樂頌、音階、五聲音階、掃描線、星空、跑馬燈文字、生命遊戲）、麥克風找音/調音、右手、動畫、原始封包、電量。沒有硬體時會在畫面上模擬指板。
- `src/poputar_protocol.py` — 同協定的 Python 參考實作。
- `notes/PROTOCOL-NOTES.md` — 協定事實、裝置辨識、逆向方法與未解問題。
- `tests/` — Python 單元測試、JS/Python 一致性（`node tests/test_parity.mjs`）、音理/音高/封包還原（`node tests/test_music.mjs`）、無頭 Chrome 整頁測試（`tests/browser.html`，內建假吉他）。

## 狀態
協定來自對原廠 app 的**靜態分析**，**尚未在真機驗證**。歡迎在 issue 回報實測結果（藍牙名稱、哪條弦對應哪一列、F2/F3/F5 的實際效果）。

## 範圍與聲明
- 目的是讓自己擁有的設備在原廠 app 停更後仍可使用（互通性）。
- 本專案與原廠無關；**不包含**原廠 APK、反編譯原始碼或其資源，只有協定事實與自行撰寫的程式碼。
- 目前只涵蓋 `FFA0` GATT 的燈號控制；麥克風判斷、課程、帳號等原廠 app 功能不在其中。
