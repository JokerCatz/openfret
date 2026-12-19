# openfret — 逆向筆記（協定事實與方法）

目標：`com.gt.musicalcp`（音乐CP / 音樂CP / PopuMusic）v6.6.35，取出智慧吉他（Poputar / Populele）的 BLE 協定，供自行實作。
用途：自己的設備互通性分析。APK 來源：本機手機 `adb pull`（本機 `apk/`（不入庫），208MB）。

## 架構
- Unity IL2CPP（`libil2cpp.so` + `global-metadata.dat`），遊戲邏輯在 C#。
- BLE 傳輸層在 Java：`com.gt.poputar.helper.BLEHelper`（FastBle 函式庫），Unity 端橋接類別 `ADPoputarBLE`。
- 另有 BLE-MIDI 路徑：`MidiDeviceHelper`、`ConnectedMIDIManager`、`No2FirmwareSession`（No2 韌體 / OTA）。
- `libChordixPlugin.so`（23MB）：和弦相關，尚未分析。

## 已確認的 BLE 傳輸（來源：BLEHelper.java）
| 項目 | 值 |
|---|---|
| 掃描（Populele） | 裝置名稱含 `populele` |
| 掃描（Poputar） | 裝置名稱含 `poputar` |
| 掃描（MIDI） | Service UUID `03B80E5A-EDE8-4B33-A751-6CE34EC4C700`（標準 BLE-MIDI） |
| Service | `0000FFA0-0000-1000-8000-00805F9B34FB` |
| 寫入（app→吉他） | `0000DC86-0000-1000-8000-00805F9B34FB` |
| 通知（吉他→app） | `0000FFA3-0000-1000-8000-00805F9B34FB` |
| 通知內容（已知） | `b[0]==0x6F`(111)：電量 = `(b[3]<<8)\|b[4]` |

## 尚未知（下一步）
- 寫入封包格式（LED 亮燈 / 和弦 / 音符指令）：在 Unity C# 內，Java 端只是把 byte[] 原樣送出。
- 吉他→app 其他通知（按弦 / 撥弦事件？）。

## 方法
1. 靜態：Il2CppDumper（需 dotnet）還原 C# 方法名 → 在 `libil2cpp.so` 找 ADPoputarBLE 的封包組裝。
2. 動態（最可靠）：開啟手機「藍牙 HCI 側錄」，實際操作 app + 吉他，從 bugreport 取 btsnoop_hci.log 用 Wireshark/tshark 解析。

---
## 協定（靜態逆向，來源 libvalidmanager.so `BLEProcess::Get*Data`，ARM64 -O0 易讀）
封包由原生函式庫組好，經 `BLEHelper.sendData(byte[])` 寫入 `DC86`。第 0 位元組是指令類型。
輸入字串陣列格式：`"弦:格"`（分隔符 `:`，弦 1..6，格 0..24）。

| 指令 | 長度 | 內容 |
|---|---|---|
| Left（左手按弦燈） `F1` | 19 | `[F1] + 18 bytes`。每弦 3 bytes：弦 s 的區塊起點 `(6-s)*3`，byte 索引 = `(6-s)*3 + ceil(fret/8)`；bit = `fret%8==0 ? 0 : 8-(fret%8)`→ mask `1<<bit`（fret1=0x80 … fret7=0x02, fret8=0x01）；`+=` 累加；fret==0 略過 |
| Striking `F5` | 19 | 同 Left 但表頭 `F5`，且 fret==0 不略過（會落在 `(6-s)*3` 位元組 bit0，疑似 bug / 空弦標記） |
| Right（右手撥弦） | 8 | `[beat==0?F3:F2][strMask][capo][0x14][00][00][00][beat/20]`；strMask 每條弦 `+= 1<<(s+1)`（s=1→0x04 … s=6→0x80） |
| Breathing | 8 | `F4 01 00 00 00 00 00 00` |
| MerryGoRound | 8 | `F4 [02\|03 隨機] 00 00 00 00 00 00` |
| Custom(flag) | 19 | 僅 flag==2：`F1 00…00`（全零 = 全滅？）；其他 flag 回 NULL |

`beat`＝C# 傳入的 int，native 內 `/20` 後截成 1 byte。
吉他→app：`FFA3` 通知，`b[0]==0x6F` 為電量 `(b[3]<<8)|b[4]`。

## 補完（第二輪，C# 端 + StrikingHelper）
- `beat`：C# `SendRightData(string[] wires, float beatlength)` 做 `(int)(beatlength*1000)`（0x447A0000=1000.0f），單位秒→毫秒；
  native 再 `/20` 存成 1 byte → 每單位 20 ms，最大 255 → 5.1 秒。右手 wires 是 `Int32.ToString` 的純數字（"1".."6"）。
- `capo`：`SendRightData` 內寫死 0（byte2 在實際 app 永遠 0）；左手字串在 `GameBLE.SendMusicLeftData` 內會加上 capo 到格數（推測）。
- `SendCustomData(2)`＝`F1 + 18×00`＝全部格燈熄滅；結束、暫停、調音器皆會送。flag≠2 回傳 NULL（不送）。
- `ReadInit(cb)` 只註冊電量回呼，**沒有主動查詢封包**；電量靠吉他自己 notify 推送。
- `StrikingHelper`（native）：`startBreathing()`→F4 01；`startMerryGoRound()`→F4 02/03；`stopStriking()`→`SendLeftData(NULL,0)`＝清燈。
  `StrikingManager::onData(float*)` 是**麥克風音訊**分析 → 偵測你撥到哪條弦/哪格，再用 `F5`（Striking）亮燈做回饋。
  結論：吉他本身沒有按弦感測器回報，**演奏判斷全靠手機麥克風**；吉他→app 只有電量。
- 吉他功能總結：指板 LED（左手 F1 / 回饋 F5）、撥弦側指示（F2/F3 右手）、呼吸燈 / 旋轉燈動畫、電量回報。

## 狀態（2026-12-19）
- 參考實作：`src/poputar_protocol.py`；測試：`tests/test_protocol.py`（用手算向量，尚未用真機驗證）。
- 已解：beat 單位、capo、Striking 用途、電量不需輪詢（見上節）。
- 仍未知：F2/F3「右手」在實體吉他上確切亮哪裡、F5 與 F1 的視覺差異、T1/T2 差異 → 需真機。
- `No1`/`No2` 是電子琴（MIDI 鍵盤）裝置，與吉他無關。T1/T2 型號差異未知，需用真機掃描名稱（nRF Connect）確認。
- 註：`libChordixPlugin.so` 為和弦偵測（音訊），非 BLE，暫不分析。
- 驗證計畫（有電池後）：用 bleak 連 T2，寫入 `left(["1:1"])` 看第 1 弦第 1 格是否亮；再試 right / breathing。

## 裝置辨識（app 如何找到設備）
來源：`BLEHelper.java` + FastBle `BleScanPresenter`（`setDeviceName(fuzzy=false, name)` → **精確相等**比對，區分大小寫）。
| 類別 | 掃描條件 | 連線後 |
|---|---|---|
| 吉他 Poputar | 廣播名稱 == `poputar` | Service `FFA0`，寫 `DC86`，通知 `FFA3` |
| 尤克里里 Populele | 廣播名稱 == `populele` | 同上（同一組 `FFA0` GATT；app 內由 `InstrumentType` 決定資料） |
| 電子琴 No1 / No2、其他 BLE-MIDI | Service UUID `03B80E5A-EDE8-4B33-A751-6CE34EC4C700`（標準 BLE-MIDI） | 走 `MidiDeviceHelper`（Android MIDI API），非 FFA0 |
- 掃描後 app 只回傳 `{name, mac, rssi, isConnected}` 的 JSON 給 Unity；T1/T2 是否共用名稱 `poputar` 尚未確認 → 網頁版提供「顯示所有裝置」選項供實測。
- 連線成功後立刻對 `FFA3` 開通知（只處理 `0x6F` 電量）。
- 尚未分析：BLE-MIDI 裝置（No1/No2）的 SysEx / 韌體升級協定（`No2FirmwareSession`）。

## 網頁 demo 的假設（待真機驗證）
- 弦編號：**真機實測確認** 弦 1 = 高音側（跑馬燈 F 的上橫落在高音那側）。玩家低頭看琴時低音弦在上，所以文字需上下翻轉才正向（網頁預設翻轉）。
- LED 格數：**真機實測為 6 弦 × 16 格**（網頁預設 16，可改）。F1 封包可定址到 24 格，但硬體只有 16。
- 空弦（fret 0）在 F1 中被略過，所以 demo 只會用有按弦的位置；和弦指法中的空弦不亮燈。
- 跑馬燈/生命遊戲把 6 條弦×N 格當作 LED 點陣，每幀以一個 F1 封包送出（最新幀優先，來不及送的舊幀會被丟棄）。

## 真機實測結果（2026-12-19，T2）
- 指板 LED：**6 弦 × 16 格，單色黃綠**；無亮度、無彩色（官方 demo 也沒有）。F1 封包可定址 24 格，硬體只有 16。
- `F4 04`：假頻譜（spectrum）閃動效果——app 程式路徑中未見，測試發現。已加入網頁與 `spectrum()`。
- `F4 00 / 05+`：無特別效果。右手封包中間位元組（byte3~6）改值：無明顯亮度/顏色變化。
- F1 與 F5 外觀：未回報差異（視為相同）。
