# Sprint vdb 0.27 — 計畫 / 契約 / 計時表（代碼待修低風險收尾）

基線（2026-12-02 01:13:28 HKT）：tsc 0；540 tests pass／0 fail（連跑兩次）；雙 base build 成功（vdb 0.26）。
終局（2026-12-02 01:21:45 HKT）：tsc 0；559 tests pass / 0 fail / 0 skipped；雙 base build 成功；vdb 0.27。全量連跑兩次穩態無 flake。

## 切片實作結果

### A 資料層守門／歸一（s_000XRZhqOoT）
- **`getZoneNarrativeProfile` default**：新增匯出 `DEFAULT_ZONE_NARRATIVE_PROFILE = 'dorm'`；函式開頭 `typeof zoneId !== 'string'` 守門，switch 補 `default`；未知／空字串／非字串退化中性居住檔位（warm 基準、通用 clutter 倍率）。37 區既有回傳逐一不變（blueprint 1／dorm 3／corridor 4／stair_shaft 2／lobby 1／archive 4／surveillance 4／lab 5／cold 1／core 3／mirror 2／model_pack 7）。
- **`e5BackupCable` 嚴格布林**：`Boolean(source.e5BackupCable)` → `source.e5BackupCable === true`；字串／數字／物件／陣列／null／undefined／NaN 降 false，其餘欄位容錯保留。
- **`filesCollected` 去重**：保留非字串過濾；補 `Set` 穩定順序去重（首次出現優先）；未知／退役 id 向前相容保留，不對 CLUE_MAP 驗證。
- **`touchHandedness` 常數**：`DEFAULT_TOUCH_HANDEDNESS = 'right'`，`defaultSettings()` 與 `normalizeSettings()` 回退共用；零行為差異。
- 補測試 8 例：narrative default 2、嚴格布林 1、filesCollected 3、觸控慣手 2。

### B RNG 去重＋reduced-motion 監聽（s_000XRZhq8Ug）
- **RNG 單一來源**：`materialCardCanvas.ts` 移除自有 LCG，改 `import { makeRng } from './seedRng'` 並 re-export 向後相容；`materialCanvasBuilders.ts` 直接改從 seedRng 匯入。全 src LCG 係數（1664525／1013904223／4294967296）僅 seedRng.ts 一處；8 個種子前 40 值序列逐值相等。
- **reduced-motion change 監聽**：新 three-free 模組 `reducedMotion.ts`（`REDUCED_MOTION_QUERY`／`resolveReducedMotionMatches`／`resolveReducedMotionMediaQuery`，畸形 host 安全退化 null/false）。SceneEngine 建構式 attach 一次；回調 disposed 守門 → 重讀 matches → 沿用 `resolveMenuMotionParams` 重算 menuMotion；dispose 路徑成對 detach（現代 `removeEventListener`＋舊式 `removeListener` 退路）；無 matchMedia 安全 no-op。
- 補測試 11 例：RNG 序列一致 1；reduced-motion 10（matches 嚴格判定、MQL 解析、無 matchMedia／拋錯／非物件退化、stub 現代與舊式成對、no-op、source 級 handler 守門與建構／dispose 成對）。

## 基線 → 終局 chunk（min／gzip KB，subpath base `/7201map/`）
| chunk | 0.26 終局 | 0.27 終局 |
|---|---|---|
| three-vendor | 668.63／166.90 | 668.63／166.90（不變） |
| SceneEngine | 360.80／105.53 | 361.75／105.69 |
| index | 381.32／120.31 | 381.42／120.36 |
| material-canvas-builders | 22.37／6.43 | 22.43／6.48（seed-rng 併入） |
| zone-lighting | 0.99／0.53 | 0.99／0.53（不變） |
| CSS | 61.35／12.03 | 61.35／12.03（不變） |
| react-vendor | 218.22／68.14 | 218.22／68.14（不變） |

root base：SceneEngine 361.74／105.68、index 381.40／120.30、three-vendor 668.63／166.90。`seed-rng` 獨立小 chunk（0.13／0.13）因引用併入 material-canvas-builders；來源仍單一 LCG，manualChunks 規則未動。SceneEngine 增量來自監聽接線與 reducedMotion 模組。

## 測試
540 → 559；0 fail／0 skipped；全量連跑兩次皆 559／0 fail。新增 19：A 8、B 11。測試檔 62 → 63。既有回歸全保留。

## 邊界核對
- 16 m4a 完整、14 預載斷言不變；孤兒鼻區 B/C 未接線未刪；存檔 schema v1 向後相容，未新增不相容欄位；未碰 `.github/workflows`、狀態機、渲染管線、關卡／台詞／線索／成就。
- staging `../7201map/` 零檔案更動；未 rsync、未 commit/push、未部署 gh-pages；node_modules symlink 未動；線上維持 vdb 0.9。
- 版本三處同步：version.ts vdb 0.27／0.27.0、package.json 0.27.0、metadata.json vdb 0.27。

## 留待辦（收斂分類見 `reference/backlog-classified-vdb0.26.md`，內容已更新至 0.27）
- 代碼待修 9 項：filesCollected 嚴格 CLUE_MAP 驗證（相容政策前置）、BGM once 顯式解除、三個 lifecycle 守門接線（手勢旗標前置）、legacy 寫前正規化、detailDressing tier 倍率、狀態機 play→menu 邊、Z29 predicate、builder 型別簽名、跨切片 attribution。
- 實機待驗／設計待案分類同前輪清單，未本輪擴增。

## 計時表（HKT，真實牆鐘）
| 階段 | 起 | 訖 | 牆鐘 |
|---|---|---|---|
| 基線／盤點 | 01:13:28 | 01:14 | 約 0.5 min |
| A／B 平行實作 | 01:14 | 01:20 | 約 6 min（平行；A 約 6.2、B 約 5.5 min） |
| 整合覆核＋驗收＋升版＋文檔 | 01:20 | 01:21:45 | 約 1.7 min |
| **總牆鐘** | 01:13:28 | 01:21:45 | **約 8.3 min** |
