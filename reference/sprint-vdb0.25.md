# Sprint vdb 0.25 — 計畫 / 契約 / 計時表

基線（2026-12-02 00:33:41 HKT）：tsc 0；510 tests pass；雙 base build 成功（vdb 0.24）；基線 chunk 00:34:35 量測。
終局（2026-12-02 00:45:50 HKT）：tsc 0；533 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.25。全量連跑兩次穩態無 flake。

## 切片實作結果

### A 分頁切換／暫停與自動播放守門（s_000XpPldTip）
- 新 three-free／DOM-free 模組 `src/three/lifecycleGuards.ts`：`shouldSuspendPlaybackOnHidden`／`shouldClearInputOnBlur`／`autoplayGestureGate`／`shouldResumePlaybackOnVisible`／`shouldAdvanceAnimation`；僅明確 `true` 開路，退化輸入中性安全預設不拋例外。
- `bgmManager.ts` 補 `pauseAllBgm()`：暫停全部 bed／sting，撤回 pending fade ramp、deferred pause 計時器、soft-loop poller；保留 active bed key、zone、state 與各元素 playhead／volume（與 `stopAllBgm()` 歸零重置區隔）。無主動 `resume()` API：visible 後由下一次 zone／state refresh 或互動走既有 silent-catch `play()` 重試，避免觸發自動播放封鎖。
- `SceneEngine`：`visibilitychange` hidden → 清輸入＋`pauseAllBgm()`；blur 維持僅清輸入不動 BGM；選單背景 tick 閘門改走 `shouldAdvanceAnimation`，行為等價；監聽器註冊／移除一一對稱。
- 新增測試 12：lifecycleGuards 8（hidden/blur/手勢/續播/退化/反函式等價）、bgmManager 4（pause 保留 playhead 與 volume、空主機重複呼叫不拋、autoplay rejection 吞掉、快取元素重試）。

### B 離開前存檔安全（s_000XpPldAlo）
- 寫入路徑核對：`commitSaveState` 每次進度變更同步 `setSaveState`＋`persistSaveState`（同步 `localStorage.setItem`）＋`engine.syncSaveState`；11 處呼叫點無旁路改 ref；槽寫入／刪除／設定皆同步 flush。結論：不依賴 `beforeunload`／`pagehide`，程式內未新增 unload 監聽器。
- 最小修復：`readStore` 對未知／未來 `schemaVersion`（明確存在且 ≠ 1）退化空 store，不半解析未來格式；schema 形狀與版本號不動。
- 既有契約保留：槽內 `state` 壞掉時正規化成新鮮狀態，而非拒絕整個槽；upsert 按 slotId 原地覆蓋不增生；legacy 遷移單向冪等。
- 新增測試 7：saveSlots 4（未知版本退化、壞條目不毀好槽、混合好壞排序、重複 upsert 冪等）、puzzleEngine 3（非有限 loopLevel／非物件根、陣列過濾非有限值、null/陣列/純量根載入退化）。

### C 文檔／審計收斂＋純模組續拆與回收複掃（s_000XpPlFOFs）
- 文檔：README 待辦清理 6 項過時／矛盾條目（vdb 0.24 已完成的 `.map`／`.filter` GC、已接線的 reduced-motion 頭部 bob 等自待辦移除；測試檔數 59→60）；新增 `reference/state-summary-vdb0.25.md` 與 `reference/audit-doc-convergence-slice-c.md`。
- 續拆：`zoneLighting.ts` 補 `resolveBulkheadPalette(tone)`（cone／light／glint hex＋光強，未知退化 warm），`detailDressing` 護罩燈錐／補光／積水 glint 委派；牆裂／塵粒／迷霧／水滴四處內聯 tier 三元改走既有 `selectDetailTierCount`。
- 回收複掃：監聽器成對，geometry／material／texture／陰影 RT／PMREM／共用桶／bloomPass dispose／InstancedMesh buffer 釋放對稱，無新低懸果。
- 新增測試 4：bulkhead 色盤 resolver 斷言。

## 基線 → 終局 chunk（min／gzip kB，subpath base `/7201map/`）
| chunk | 0.24 終局 | 0.25 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 360.91／105.60 | 360.86／105.58 |
| index | 381.00／120.29 | 381.32／120.31 |
| zone-lighting | 0.69／0.41 | 0.99／0.53 |
| ray-hit-target | 0.26／0.19 | 0.26／0.19（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |
| react-vendor | 218.22／68.14 | 218.22／68.14（不變） |

root base build：SceneEngine 360.85／105.57、index 381.30／120.30、three-vendor 668.63／166.90。

## 測試
510 → 533；0 fail／0 skipped；全量連跑兩次皆 533／0 fail。新增 23：A 12、B 7、C 4。既有回歸全保留。

## 邊界核對
- 16 m4a 完整（10 bed＋2 sting＋2 tape＋孤兒鼻區 B/C 未接線未刪）；14 預載斷言未動；無 GLTFLoader；四怪物落點／朝向未動；存檔 schema 向後相容，未新增不相容欄位；未碰 `.github/workflows`。
- staging `../7201map/` 零檔案更動（最新 mtime 07:38 早於本輪基線）；未 rsync、未 commit/push、未部署 gh-pages；node_modules symlink 未動；線上維持 vdb 0.9。
- 版本三處同步：version.ts vdb 0.25／0.25.0、package.json 0.25.0、metadata.json vdb 0.25。

## 留待辦（已寫入 README 與 state-summary）
- BGM once 監聽器顯式解除；每幀移動輸入物件、迷你圖 pose 生命週期待實機 GC／幀數 profiling。
- scuffs 平行公式 `14×clutterMultiplier` 待評估統一走 tier resolver；門洞側別／錨點、`isFreeSpot` 等閉包日後抽離需先重塑傳參。
- 既有 backlog 延續：Z29 第五週目資料層 predicate、Z23 反向連結、filesCollected 嚴格驗證、`e5BackupCable` 嚴格布林、enter_zone 無 any 回退、跨切片位元組 attribution、three-free 模組獨立分包待實機量測、狀態機 play→menu 邊。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線／盤點 | 00:33:41 | 00:34:35 | 約 0.9 min |
| A／B／C 平行實作 | 00:34 | 00:43 | 約 9 min（平行；A 約 7.2、B 約 4.5、C 約 9.3 min） |
| 整合覆核＋驗收＋升版 | 00:43 | 00:45:50 | 約 2.8 min |
| **總牆鐘** | 00:33:41 | 00:45:50 | **約 12.1 min** |
